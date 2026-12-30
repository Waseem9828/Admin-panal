import type { NavModuleId } from '../types/admin';

export type Lang = 'en' | 'hi';

export const navLabels: Record<NavModuleId, { en: string; hi: string }> = {
  dashboard: { en: 'Home', hi: 'होम' },
  withdrawals: { en: 'Withdrawals', hi: 'पैसे निकालें' },
  deposits: { en: 'Deposits', hi: 'जमा पैसे' },
  users: { en: 'Players', hi: 'खिलाड़ी' },
  matches: { en: 'Matches', hi: 'मैच' },
  support: { en: 'Complaints', hi: 'शिकायतें' },
  settings: { en: 'Settings', hi: 'सेटिंग्स' },
  // Kept for type compatibility
  wallets: { en: 'Wallets', hi: 'वॉलेट' },
  leaderboard: { en: 'Leaderboard', hi: 'लीडरबोर्ड' },
  transactions: { en: 'History', hi: 'हिस्ट्री' },
  reports: { en: 'Reports', hi: 'रिपोर्ट' },
  notifications: { en: 'Messages', hi: 'मैसेज' },
  security: { en: 'Security', hi: 'सुरक्षा' },
};

export const uiText = {
  signOut: { en: 'Logout', hi: 'लॉग आउट' },
  search: { en: 'Search', hi: 'खोजें' },
  refresh: { en: 'Refresh', hi: 'ताज़ा करें' },
  saveChanges: { en: 'Save', hi: 'सेव करें' },
  cancel: { en: 'Cancel', hi: 'रद्द करें' },
  close: { en: 'Close', hi: 'बंद करें' },
  approve: { en: 'Approve', hi: 'मंज़ूर करें' },
  reject: { en: 'Reject', hi: 'रद्द करें' },
  receipt: { en: 'Receipt', hi: 'रसीद' },
  addMoney: { en: 'Add Money', hi: 'पैसे जोड़ें' },
  penalty: { en: 'Penalty', hi: 'पेनल्टी' },
  profile: { en: 'Details', hi: 'पूरी जानकारी' },
  all: { en: 'All', hi: 'सभी' },
  pending: { en: 'Pending', hi: 'बाकी' },
  approved: { en: 'Approved', hi: 'मंज़ूर' },
  paid: { en: 'Paid', hi: 'भुगतान हुआ' },
  rejected: { en: 'Rejected', hi: 'रद्द' },
  active: { en: 'Active', hi: 'चालू' },
  blocked: { en: 'Blocked', hi: 'ब्लॉक' },
  suspended: { en: 'Hold', hi: 'होल्ड' },
  live: { en: 'Live', hi: 'चालू मैच' },
  waiting: { en: 'Waiting', hi: 'इंतज़ार' },
  completed: { en: 'Finished', hi: 'पूरा' },
  disputed: { en: 'Dispute', hi: 'झगड़ा' },
  cancelled: { en: 'Cancelled', hi: 'रद्द' },
  open: { en: 'Open', hi: 'नया' },
  resolved: { en: 'Solved', hi: 'हल' },
  menuTitle: { en: 'Main Menu', hi: 'मुख्य मेन्यू' },
};
