export type AdminRole =
  | 'super_admin'
  | 'finance_admin'
  | 'game_manager'
  | 'support_admin'
  | 'viewer';

export type WalletBucket = 'deposit' | 'reward' | 'bonus' | 'winning';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'disabled';
  twoFactorEnabled: boolean;
  lastLogin: string;
  createdAt: string;
  avatarUrl?: string;
}

export interface AdminSession {
  id: string;
  adminId: string;
  adminName: string;
  role: AdminRole;
  device: string;
  browser: string;
  ip: string;
  location: string;
  createdAt: string;
  lastActiveAt: string;
  isCurrent?: boolean;
  suspicious?: boolean;
}

export interface LoginHistoryEntry {
  id: string;
  adminEmail: string;
  adminName: string;
  role: AdminRole;
  ip: string;
  device: string;
  location: string;
  status: 'success' | 'failed' | 'blocked';
  reason?: string;
  timestamp: string;
}

export interface WalletBalances {
  deposit: number;
  reward: number;
  bonus: number;
  winning: number;
}

export interface PlayerSession {
  id: string;
  device: string;
  os: string;
  ip: string;
  appVersion: string;
  lastActiveAt: string;
}

export interface PlayerUser {
  id: string;
  name: string;
  mobile: string;
  email: string;
  registrationDate: string;
  lastLogin: string;
  status: 'active' | 'blocked' | 'suspended';
  isOnline: boolean;
  totalMatches: number;
  totalWins: number;
  totalLosses: number;
  upiId: string;
  bankAccount?: string;
  ifscCode?: string;
  wallet: WalletBalances;
  statusReason?: string;
  updatedByAdmin?: string;
  sessions: PlayerSession[];
}

export interface DepositRequest {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  amount: number;
  upiTransactionId: string;
  payerUpiId: string;
  status: 'pending' | 'approved' | 'rejected';
  requestDate: string;
  processedDate?: string;
  processedBy?: string;
  rejectionReason?: string;
  idempotencyKey?: string;
  bankName: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  userName: string;
  userMobile: string;
  amount: number;
  availableWinningAtRequest: number;
  method: 'upi' | 'bank';
  upiId?: string;
  bankDetails?: {
    accountHolder: string;
    accountNumber: string;
    ifsc: string;
    bankName: string;
  };
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  requestDate: string;
  processedDate?: string;
  processedBy?: string;
  paymentReference?: string;
  adminNotes?: string;
  rejectionReason?: string;
  idempotencyKey?: string;
}

export type TransactionType =
  | 'deposit'
  | 'withdrawal'
  | 'withdrawal_refund'
  | 'match_entry'
  | 'match_winning'
  | 'reward'
  | 'bonus'
  | 'refund'
  | 'admin_credit'
  | 'admin_debit';

export interface LedgerTransaction {
  id: string;
  userId: string;
  userName: string;
  type: TransactionType;
  walletBucket: WalletBucket;
  direction: 'credit' | 'debit';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceId: string;
  description: string;
  adminId?: string;
  adminName?: string;
  status: 'completed' | 'reversed' | 'pending';
  timestamp: string;
}

export interface MatchEventLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  detail: string;
}

export interface LudoMatch {
  id: string;
  roomCode: string;
  mode: 'Classic 2P' | 'Quick 2P' | 'Arrow Classic';
  player1Id: string;
  player1Name: string;
  player2Id: string;
  player2Name: string;
  entryFee: number;
  commissionRate: number;
  commissionAmount: number;
  prizePool: number;
  status: 'waiting' | 'live' | 'completed' | 'cancelled' | 'disputed';
  startTime: string;
  endTime?: string;
  winnerId?: string;
  winnerName?: string;
  winningAmount?: number;
  transactionRef?: string;
  disputeNote?: string;
  manualOverride?: boolean;
  overrideReason?: string;
  overrideBy?: string;
  logs: MatchEventLog[];
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  matchesPlayed: number;
  wins: number;
  winRate: number;
  totalWinnings: number;
  period: 'daily' | 'weekly' | 'monthly' | 'global';
  rewardEligible: number;
}

export interface RewardDistribution {
  id: string;
  period: string;
  userId: string;
  userName: string;
  category: 'Leaderboard' | 'Login Bonus' | 'Referral';
  amount: number;
  walletBucket: 'reward' | 'bonus';
  distributedAt: string;
  status: 'credited';
}

export interface SupportMessage {
  id: string;
  sender: 'user' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  category: 'payment' | 'match_dispute' | 'wallet' | 'account';
  subject: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'high' | 'normal' | 'low';
  assignedTo?: string;
  referenceId?: string;
  createdAt: string;
  updatedAt: string;
  messages: SupportMessage[];
}

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  type: 'deposit' | 'withdrawal' | 'match_result' | 'promotional' | 'maintenance';
  audience: 'all' | 'selected';
  targetUserIds?: string[];
  recipientCount: number;
  sentBy: string;
  sentAt: string;
  status: 'sent';
}

export interface AppSettings {
  version: number;
  gameEntryFees: number[];
  defaultEntryFee: number;
  matchCommissionPercent: number;
  minDeposit: number;
  maxDeposit: number;
  minWithdrawal: number;
  maxWithdrawal: number;
  referralBonusAmount: number;
  referralTrigger: 'first_match' | 'first_deposit' | 'signup';
  loginBonusAmount: number;
  dailyLeaderboardPool: number;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  appVersion: string;
  minSupportedVersion: string;
  supportEmail: string;
  supportPhone: string;
  termsUpdatedAt: string;
  privacyUpdatedAt: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SettingsHistoryEntry {
  version: number;
  changedBy: string;
  changedAt: string;
  summary: string;
  diff: Record<string, { from: unknown; to: unknown }>;
}

export interface AdminActivityLog {
  id: string;
  adminId: string;
  adminName: string;
  adminRole: AdminRole;
  module: string;
  action: string;
  targetType: string;
  targetId: string;
  reason?: string;
  details?: string;
  timestamp: string;
}

export interface FinancialAuditLog {
  id: string;
  idempotencyKey: string;
  adminId: string;
  adminName: string;
  userId: string;
  userName: string;
  walletBucket: WalletBucket;
  actionType: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reason: string;
  referenceId: string;
  timestamp: string;
}

export interface DashboardOverview {
  totalUsers: number;
  activeUsers: number;
  onlineUsers: number;
  totalMatches: number;
  liveMatches: number;
  completedMatches: number;
  pendingDepositsCount: number;
  pendingDepositsAmount: number;
  pendingWithdrawalsCount: number;
  pendingWithdrawalsAmount: number;
  totalDeposits: number;
  totalWithdrawals: number;
  platformRevenue: number;
  totalWalletBalance: number;
  walletBreakdown: WalletBalances;
}

export interface AnalyticsPoint {
  label: string;
  users: number;
  deposits: number;
  withdrawals: number;
  matches: number;
  revenue: number;
}

export interface FinancialReportRow {
  period: string;
  collection: number;
  payout: number;
  entryVolume: number;
  commissionRevenue: number;
  rewardsIssued: number;
  bonusesIssued: number;
  netFlow: number;
}

export type NavModuleId =
  | 'dashboard'
  | 'withdrawals'
  | 'deposits'
  | 'users'
  | 'kyc'
  | 'matches'
  | 'reports'
  | 'security'
  | 'settings'
  | 'tools'
  | 'wallets'
  | 'leaderboard'
  | 'transactions'
  | 'support'
  | 'notifications';
