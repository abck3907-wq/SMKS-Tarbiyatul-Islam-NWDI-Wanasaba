import React, { useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Building2,
  ChevronDown,
  ClipboardCheck,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  CBT_TABS,
  MANAJEMEN_TABS,
  MONITORING_GURU_TABS,
  MONITORING_SISWA_TABS,
  type CbtSubTab,
  type ManajemenSubTab,
  type MonitoringGuruSubTab,
  type MonitoringSiswaSubTab,
  type NavSection,
  type RoleType,
} from '../types/school';
import { ROLE_LABELS, SCHOOL_ASSETS } from '../data/seedData';
import { canAccessSection, getRolePolicy } from '../utils/roleAccess';
import { PWAInstallButton } from './PWAInstallButton';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Beranda',
    icon: LayoutDashboard,
  },
  {
    id: 'manajemen',
    label: 'Manajemen Sekolah',
    shortLabel: 'Manajemen',
    icon: Building2,
  },
  {
    id: 'monitoring_guru',
    label: 'Monitoring Guru',
    shortLabel: 'Guru',
    icon: UserCheck,
  },
  {
    id: 'monitoring_siswa',
    label: 'Monitoring Siswa',
    shortLabel: 'Siswa',
    icon: ClipboardCheck,
  },
  {
    id: 'cbt',
    label: 'CBT Ujian',
    shortLabel: 'CBT',
    icon: BookOpenCheck,
  },
  {
    id: 'eraport',
    label: 'E-Raport',
    shortLabel: 'Raport',
    icon: FileSpreadsheet,
  },
  {
    id: 'pengaturan',
    label: 'Pengaturan',
    shortLabel: 'Akun',
    icon: Settings,
  },
];

type ExpandableSection = 'manajemen' | 'monitoring_guru' | 'monitoring_siswa' | 'cbt';

interface AppShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  manajemenTab: ManajemenSubTab;
  onSelectManajemenTab: (tab: ManajemenSubTab) => void;
  monitoringGuruTab: MonitoringGuruSubTab;
  onSelectMonitoringGuruTab: (tab: MonitoringGuruSubTab) => void;
  monitoringSiswaTab: MonitoringSiswaSubTab;
  onSelectMonitoringSiswaTab: (tab: MonitoringSiswaSubTab) => void;
  cbtTab: CbtSubTab;
  onSelectCbtTab: (tab: CbtSubTab) => void;
  activeRole: RoleType;
  onSwitchRole: (role: RoleType) => void;
  userEmail: string | null;
  userDisplayName: string;
  isCloudSynced: boolean;
  logoUrl?: string;
  onGoogleLogin: () => Promise<void>;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onSelectSection,
  manajemenTab,
  onSelectManajemenTab,
  monitoringGuruTab,
  onSelectMonitoringGuruTab,
  monitoringSiswaTab,
  onSelectMonitoringSiswaTab,
  cbtTab,
  onSelectCbtTab,
  activeRole,
  onSwitchRole,
  userEmail,
  userDisplayName,
  isCloudSynced,
  logoUrl,
  onGoogleLogin,
  onLogout,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openSubmenu, setOpenSubmenu] = useState<ExpandableSection | null>(() =>
    activeSection === 'manajemen' ||
    activeSection === 'monitoring_guru' ||
    activeSection === 'monitoring_siswa' ||
    activeSection === 'cbt'
      ? activeSection
      : null,
  );

  useEffect(() => {
    if (
      activeSection === 'manajemen' ||
      activeSection === 'monitoring_guru' ||
      activeSection === 'monitoring_siswa' ||
      activeSection === 'cbt'
    ) {
      setOpenSubmenu(activeSection);
    }
  }, [activeSection]);

  const policy = getRolePolicy(activeRole);
  const visibleNav = NAV_ITEMS.filter((item) => canAccessSection(activeRole, item.id));
  const activeItem = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];
  const activeSubLabel =
    activeSection === 'manajemen'
      ? (MANAJEMEN_TABS.find((t) => t.id === manajemenTab)?.label ?? MANAJEMEN_TABS[0].label)
      : activeSection === 'monitoring_guru'
        ? (MONITORING_GURU_TABS.find((t) => t.id === monitoringGuruTab)?.label ??
            MONITORING_GURU_TABS[0].label)
        : activeSection === 'monitoring_siswa'
          ? (MONITORING_SISWA_TABS.find((t) => t.id === monitoringSiswaTab)?.label ??
              MONITORING_SISWA_TABS[0].label)
          : activeSection === 'cbt'
            ? (CBT_TABS.find((t) => t.id === cbtTab)?.label ?? CBT_TABS[0].label)
            : null;
  const mobileBottomItems = visibleNav.slice(0, 5);

  const handleNav = (id: NavSection, keepDrawerOpen = false) => {
    if (
      id === 'manajemen' ||
      id === 'monitoring_guru' ||
      id === 'monitoring_siswa' ||
      id === 'cbt'
    ) {
      if (activeSection === id) {
        setOpenSubmenu((prev) => (prev === id ? null : id));
      } else {
        onSelectSection(id);
        setOpenSubmenu(id);
      }
      if (!keepDrawerOpen) {
        setMobileMenuOpen(false);
      }
      return;
    }
    onSelectSection(id);
    setMobileMenuOpen(false);
  };

  const handleSelectSubTab = (section: ExpandableSection, subId: string) => {
    if (section === 'manajemen') {
      onSelectManajemenTab(subId as ManajemenSubTab);
    } else if (section === 'monitoring_guru') {
      onSelectMonitoringGuruTab(subId as MonitoringGuruSubTab);
    } else if (section === 'monitoring_siswa') {
      onSelectMonitoringSiswaTab(subId as MonitoringSiswaSubTab);
    } else {
      onSelectCbtTab(subId as CbtSubTab);
    }
    setOpenSubmenu(section);
    setMobileMenuOpen(false);
  };

  const getSubmenuConfig = (id: NavSection) => {
    if (id === 'manajemen') {
      const items = MANAJEMEN_TABS.filter((t) => policy.manajemenTabs.includes(t.id));
      if (items.length === 0) return null;
      return {
        section: 'manajemen' as const,
        label: 'Submenu Manajemen Sekolah',
        items,
        activeId: manajemenTab,
      };
    }
    if (id === 'monitoring_guru') {
      const items = MONITORING_GURU_TABS.filter((t) => policy.monitoringGuruTabs.includes(t.id));
      if (items.length === 0) return null;
      return {
        section: 'monitoring_guru' as const,
        label: 'Submenu Monitoring Guru',
        items,
        activeId: monitoringGuruTab,
      };
    }
    if (id === 'monitoring_siswa') {
      const items = MONITORING_SISWA_TABS.filter((t) => policy.monitoringSiswaTabs.includes(t.id));
      if (items.length === 0) return null;
      return {
        section: 'monitoring_siswa' as const,
        label: 'Submenu Monitoring Siswa',
        items,
        activeId: monitoringSiswaTab,
      };
    }
    if (id === 'cbt') {
      const items = CBT_TABS.filter((t) => policy.cbtTabs.includes(t.id));
      if (items.length === 0) return null;
      return {
        section: 'cbt' as const,
        label: 'Submenu CBT Ujian',
        items,
        activeId: cbtTab,
      };
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30">
        <div className="h-16 px-5 border-b border-slate-200 flex items-center gap-3 shrink-0">
          <img
            src={logoUrl || SCHOOL_ASSETS.emblem}
            alt="SMK TI NWDI Wanasaba"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
          />
          <span className="font-display font-bold text-sm text-slate-900 truncate whitespace-nowrap">
            SMK TI NWDI
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Menu utama">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const submenu = getSubmenuConfig(item.id);
            if (submenu) {
              const isOpen = openSubmenu === submenu.section;
              return (
                <div key={item.id} className="space-y-0.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => handleNav(item.id, true)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer min-h-[42px] ${
                      active
                        ? 'bg-emerald-50 text-emerald-900 font-semibold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-800' : 'text-slate-400'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-emerald-800' : 'text-slate-400'
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      role="group"
                      aria-label={submenu.label}
                      className="mt-0.5 space-y-0.5 pb-1"
                    >
                      {submenu.items.map((sub) => {
                        const subActive =
                          activeSection === submenu.section && submenu.activeId === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => handleSelectSubTab(submenu.section, sub.id)}
                            className={`w-full flex items-center pl-10 pr-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap cursor-pointer min-h-[38px] ${
                              subActive
                                ? 'bg-emerald-800 text-white font-semibold'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                            }`}
                          >
                            <span className="truncate">{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer min-h-[42px] ${
                  active
                    ? 'bg-emerald-50 text-emerald-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-800' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="desktop-role-switch" className="block text-xs font-medium text-slate-500">
              Peran Aktif
            </label>
            <select
              id="desktop-role-switch"
              value={activeRole}
              onChange={(e) => onSwitchRole(e.target.value as RoleType)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              {Object.entries(ROLE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-700 hover:border-red-200 transition-colors cursor-pointer min-h-[40px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out / Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Tutup menu"
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={logoUrl || SCHOOL_ASSETS.emblem}
                  alt="SMK TI NWDI Wanasaba"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-md object-cover border border-slate-200 shrink-0 bg-white"
                />
                <span className="font-display font-bold text-sm text-slate-900 truncate">
                  SMK TI NWDI Wanasaba
                </span>
              </div>
              <button
                type="button"
                aria-label="Tutup navigasi"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                const submenu = getSubmenuConfig(item.id);
                if (submenu) {
                  const isOpen = openSubmenu === submenu.section;
                  return (
                    <div key={item.id} className="space-y-0.5">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => handleNav(item.id, true)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-3 rounded-lg text-sm font-medium transition-colors min-h-[44px] cursor-pointer ${
                          active
                            ? 'bg-emerald-50 text-emerald-900 font-semibold'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                            isOpen ? 'rotate-180 text-emerald-800' : 'text-slate-400'
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div
                          role="group"
                          aria-label={submenu.label}
                          className="mt-0.5 space-y-0.5 pb-1"
                        >
                          {submenu.items.map((sub) => {
                            const subActive =
                              activeSection === submenu.section && submenu.activeId === sub.id;
                            return (
                              <button
                                key={sub.id}
                                type="button"
                                onClick={() => handleSelectSubTab(submenu.section, sub.id)}
                                className={`w-full flex items-center pl-10 pr-3 py-2.5 rounded-lg text-sm transition-colors whitespace-nowrap min-h-[42px] cursor-pointer ${
                                  subActive
                                    ? 'bg-emerald-800 text-white font-semibold'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                                }`}
                              >
                                <span className="truncate">{sub.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors min-h-[44px] cursor-pointer ${
                      active
                        ? 'bg-emerald-50 text-emerald-900 font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-3">
              <div>
                <label htmlFor="mobile-role-switch" className="block text-xs font-medium text-slate-500 mb-1">
                  Peran Aktif
                </label>
                <select
                  id="mobile-role-switch"
                  value={activeRole}
                  onChange={(e) => onSwitchRole(e.target.value as RoleType)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800"
                >
                  {Object.entries(ROLE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <PWAInstallButton />
              <button
                type="button"
                onClick={onLogout}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-semibold text-red-700 min-h-[44px] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out / Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header (compact height on mobile <= 56px) */}
        <header className="no-print sticky top-0 z-20 h-14 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="hidden sm:inline text-slate-400 truncate whitespace-nowrap">
                SMK TI NWDI Wanasaba
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              {activeSubLabel ? (
                <>
                  <span className="hidden md:inline text-slate-500 truncate whitespace-nowrap font-medium">
                    {activeItem.label}
                  </span>
                  <span className="hidden md:inline text-slate-300" aria-hidden="true">
                    /
                  </span>
                  <h1 className="font-display font-bold text-slate-900 truncate whitespace-nowrap text-sm sm:text-base">
                    {activeSubLabel}
                  </h1>
                </>
              ) : (
                <h1 className="font-display font-bold text-slate-900 truncate whitespace-nowrap text-sm sm:text-base">
                  {activeItem.label}
                </h1>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:block">
              <PWAInstallButton compact />
            </div>

            {!isCloudSynced ? (
              <button
                type="button"
                onClick={() => void onGoogleLogin()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Masuk Google</span>
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
                <span className="font-semibold text-emerald-800">{userDisplayName}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[160px]">{userEmail}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onLogout}
              title="Keluar"
              aria-label="Log Out"
              className="hidden sm:inline-flex items-center justify-center p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-red-700 transition-colors min-w-[38px] min-h-[38px] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10 min-w-0">
          {children}
        </main>

        {/* Mobile Bottom Tab Bar (height 60px + safe area; combined with 56px header = 116px < 15% of 844px) */}
        <nav
          aria-label="Navigasi bawah mobile"
          className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        >
          <div className={`grid items-center h-[58px]`} style={{ gridTemplateColumns: `repeat(${mobileBottomItems.length}, minmax(0, 1fr))` }}>
            {mobileBottomItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 h-full min-h-[44px] transition-colors cursor-pointer ${
                    active ? 'text-emerald-800 font-semibold' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] leading-none tracking-tight whitespace-nowrap">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};
