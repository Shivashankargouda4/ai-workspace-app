import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, UserPlus, Copy, Check, KeyRound, Building2, Shield, MessageCircle, AlertCircle, Trash2, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/client';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';

const ROLE_BADGES = {
  admin: 'bg-indigo-100 text-indigo-700',
  manager: 'bg-amber-100 text-amber-700',
  member: 'bg-slate-100 text-slate-700',
};

function extractToken(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = trimmed.match(/\/invite\/([^/?#\s]+)/i);
  if (match && match[1]) return match[1].trim();
  const clean = trimmed.split(/[?#]/)[0].trim();
  const parts = clean.split('/').filter(Boolean);
  return parts[parts.length - 1] || clean;
}

export default function Team() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    orgId,
    organization,
    organizations,
    members,
    currentUserRole,
    refreshWorkspace,
    selectOrg,
  } = useWorkspace();

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [generatedUrl, setGeneratedUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [pendingInvites, setPendingInvites] = useState([]);

  const [joinInput, setJoinInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinFeedback, setJoinFeedback] = useState(null);
  const [revokingInviteId, setRevokingInviteId] = useState(null);
  const [removingUserId, setRemovingUserId] = useState(null);
  const [leavingOrg, setLeavingOrg] = useState(false);

  const canInvite = currentUserRole === 'admin' || currentUserRole === 'manager';
  const adminCount = members.filter((m) => m.role === 'admin').length;
  const isSoleAdmin = currentUserRole === 'admin' && adminCount <= 1;

  const loadPendingInvites = useCallback(async () => {
    if (!orgId || !canInvite) {
      setPendingInvites([]);
      return;
    }
    try {
      const res = await api.get(`/orgs/${orgId}/invitations`);
      setPendingInvites(res.data?.invitations || []);
    } catch {
      setPendingInvites([]);
    }
  }, [orgId, canInvite]);

  useEffect(() => {
    loadPendingInvites();
  }, [loadPendingInvites]);

  const handleGenerateInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !orgId) return;

    setCreatingInvite(true);
    setGeneratedUrl('');
    setCopied(false);
    try {
      const res = await api.post(`/orgs/${orgId}/invite`, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });
      const fullUrl = `${window.location.origin}${res.data.inviteLink}`;
      setGeneratedUrl(fullUrl);
      setInviteEmail('');
      toast.success('Invitation link created!');
      loadPendingInvites();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate invitation link.');
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleCopy = async (text = generatedUrl) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (text === generatedUrl) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
      toast.success('Invite link copied to clipboard!');
    } catch {
      toast.error('Copy failed — please select and copy the URL manually.');
    }
  };

  const handleJoinOrg = async (e) => {
    e.preventDefault();
    const token = extractToken(joinInput);
    if (!token) {
      setJoinFeedback({ type: 'error', text: 'Paste a full invite URL or cryptographic token first.' });
      return;
    }

    setJoining(true);
    setJoinFeedback(null);
    try {
      const res = await api.post(`/orgs/join/${encodeURIComponent(token)}`);
      const msg = res.data?.message || 'Joined organization!';
      toast.success(msg);
      setJoinFeedback({ type: 'success', text: msg });
      setJoinInput('');
      if (res.data?.orgId) {
        await selectOrg(res.data.orgId);
      } else {
        await refreshWorkspace();
      }
    } catch (err) {
      const errMsg = err.response?.data?.error || 'Failed to accept invitation.';
      setJoinFeedback({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setJoining(false);
    }
  };

  const handleRevokeInvite = async (inv) => {
    if (!orgId || !inv?.id) return;
    if (!window.confirm(`Cancel the pending invite for ${inv.email}?`)) return;
    setRevokingInviteId(inv.id);
    try {
      await api.delete(`/orgs/${orgId}/invitations/${inv.id}`);
      toast.success('Invite revoked.');
      await loadPendingInvites();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to revoke invite.');
    } finally {
      setRevokingInviteId(null);
    }
  };

  const handleRemoveMember = async (member) => {
    if (!orgId || !member?.id) return;
    if (!window.confirm(`Remove ${member.name} from ${organization?.name || 'this organization'}?`)) return;
    setRemovingUserId(member.id);
    try {
      await api.delete(`/orgs/${orgId}/members/${member.id}`);
      toast.success(`${member.name} removed from organization.`);
      await refreshWorkspace(orgId);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to remove member.');
    } finally {
      setRemovingUserId(null);
    }
  };

  const handleLeaveOrg = async () => {
    if (!orgId) return;
    if (isSoleAdmin) {
      toast.error('You are the sole Admin of this group. Another Admin must exist before you can exit.');
      return;
    }
    const orgLabel = organization?.name || 'this organization';
    if (!window.confirm(`Are you sure you want to exit ${orgLabel}? You will lose access to its workspaces and tasks.`)) {
      return;
    }
    setLeavingOrg(true);
    try {
      await api.post(`/orgs/${orgId}/leave`);
      localStorage.removeItem('activeOrgId');
      toast.success(`You have exited ${orgLabel}.`);
      await refreshWorkspace();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to exit organization.');
    } finally {
      setLeavingOrg(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Team &amp; Organization
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Active Organization:{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{organization?.name || 'Workspace'}</span>
            {' • '}Role:{' '}
            <span className="capitalize font-semibold text-brand-600 dark:text-brand-400">{currentUserRole}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {organizations.length > 1 && (
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-slate-400" />
              <select
                value={orgId || ''}
                onChange={(e) => selectOrg(Number(e.target.value))}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 shadow-sm"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name} ({org.role})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            disabled={leavingOrg || isSoleAdmin}
            onClick={handleLeaveOrg}
            title={
              isSoleAdmin
                ? 'Sole Admin cannot exit. Another Admin must exist first.'
                : `Exit ${organization?.name || 'organization'}`
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-200 dark:border-rose-800 rounded-xl text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LogOut className="w-4 h-4" />
            {leavingOrg ? 'Exiting...' : 'Exit Group'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Invite Team Member */}
        <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400">
              <UserPlus className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Invite a Team Member</h3>
          </div>

          {canInvite ? (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate a single-use cryptographic invite link. Send it to a registered teammate (or have them register first) and open the link to join{' '}
                <strong className="text-slate-700 dark:text-slate-200">{organization?.name}</strong>.
              </p>

              <form onSubmit={handleGenerateInvite} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                    Teammate Email
                  </label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="teammate@example.com"
                    className="w-full px-3.5 py-2 text-sm bg-slate-50/60 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-700 dark:text-white"
                  >
                    <option value="member">Member (tasks, chat, docs, files)</option>
                    <option value="manager">Manager (+ workspaces &amp; invites)</option>
                    <option value="admin">Admin (full organization control)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={creatingInvite}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white rounded-xl text-sm font-semibold transition shadow-md shadow-brand-600/20 disabled:opacity-50"
                >
                  <UserPlus className="w-4 h-4" />
                  {creatingInvite ? 'Generating...' : 'Generate Invite Link'}
                </button>
              </form>

              {generatedUrl && (
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="text-xs font-semibold text-emerald-800">
                    Share this invite link (valid 7 days, single-use):
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={generatedUrl}
                      onClick={(e) => e.target.select()}
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-emerald-200 rounded text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopy(generatedUrl)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-medium shrink-0"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
              )}

              {pendingInvites.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="text-xs font-semibold text-slate-600">
                    Active Pending Invites ({pendingInvites.length}) — Copy &amp; open in teammate&apos;s browser:
                  </div>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {pendingInvites.map((inv) => {
                      const url = `${window.location.origin}${inv.inviteLink}`;
                      return (
                        <div
                          key={inv.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-800 truncate">{inv.email}</div>
                            <div className="text-[11px] text-slate-500 capitalize">
                              Role: {inv.role} • Expires {new Date(inv.expires_at).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleCopy(url)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded text-[11px] font-medium"
                            >
                              <Copy className="w-3 h-3" />
                              Copy Link
                            </button>
                            <button
                              type="button"
                              disabled={revokingInviteId === inv.id}
                              onClick={() => handleRevokeInvite(inv)}
                              title="Revoke invite"
                              className="inline-flex items-center gap-1 px-2 py-1 bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 rounded text-[11px] font-medium disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              Revoke
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
              <Shield className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                Only <strong>Admin</strong> or <strong>Manager</strong> members can generate new invite links.
              </span>
            </div>
          )}
        </div>

        {/* Join Another Organization */}
        <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <KeyRound className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white text-base">Join Another Organization</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Have an invite link or token from another team? Paste it below to join their organization and switch into it.
          </p>
          <form onSubmit={handleJoinOrg} className="space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                Invite URL or Token
              </label>
              <input
                type="text"
                value={joinInput}
                onChange={(e) => {
                  setJoinInput(e.target.value);
                  if (joinFeedback) setJoinFeedback(null);
                }}
                placeholder="Paste copied link e.g. http://localhost:5000/invite/abc123..."
                className="w-full px-3.5 py-2 text-sm bg-slate-50/60 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 dark:text-white rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {joinFeedback && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
                  joinFeedback.type === 'error'
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{joinFeedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={joining || !joinInput.trim()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold transition shadow-sm disabled:opacity-50"
            >
              {joining ? 'Joining...' : 'Accept Invite'}
            </button>
          </form>
        </div>
      </div>

      {/* Members Directory */}
      <div className="bg-white/95 dark:bg-slate-900/90 backdrop-blur-sm rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-slate-500 dark:text-slate-400" />
            <h3 className="font-bold text-slate-900 dark:text-white text-base">
              Members ({members.length})
            </h3>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-6">Member</th>
                <th className="py-3 px-6">Email</th>
                <th className="py-3 px-6">Role</th>
                <th className="py-3 px-6">Joined</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-sm">
              {members.map((m) => {
                const canRemoveThisMember =
                  canInvite && m.id !== user?.id && (currentUserRole === 'admin' || m.role !== 'admin');
                const avatarSrc =
                  m.avatar_url ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(m.name || 'Member')}`;
                return (
                  <tr key={m.id} className="group hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="py-3.5 px-6 font-semibold text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-3">
                        <img
                          src={avatarSrc}
                          alt={m.name}
                          className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0 transition-transform duration-200 group-hover:scale-110 group-hover:ring-2 group-hover:ring-brand-500/30"
                        />
                        <span>{m.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-6 text-slate-600 dark:text-slate-300">{m.email}</td>
                    <td className="py-3.5 px-6">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          ROLE_BADGES[m.role] || ROLE_BADGES.member
                        }`}
                      >
                        {m.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-500 dark:text-slate-400">
                      {m.joined_at ? new Date(m.joined_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      {m.id !== user?.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/chat?dmUserId=${m.id}`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-brand-600 hover:text-white text-slate-700 text-xs font-medium transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            DM
                          </button>
                          {canRemoveThisMember && (
                            <button
                              type="button"
                              disabled={removingUserId === m.id}
                              onClick={() => handleRemoveMember(m)}
                              title={`Remove ${m.name}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-medium transition disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {removingUserId === m.id ? 'Removing...' : 'Remove'}
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">You</span>
                          {!isSoleAdmin && (
                            <button
                              type="button"
                              disabled={leavingOrg}
                              onClick={handleLeaveOrg}
                              title={`Exit ${organization?.name || 'group'}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-medium transition disabled:opacity-50"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              {leavingOrg ? 'Exiting...' : 'Exit'}
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
