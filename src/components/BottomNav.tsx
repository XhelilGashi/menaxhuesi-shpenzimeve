import { Home, PieChart, History, Settings } from 'lucide-react';
import { useLanguage } from '@/src/lib/i18n';
import { motion } from 'motion/react';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  const { t } = useLanguage();

  const tabs = [
    { id: 'home', icon: Home, label: t('home') },
    { id: 'stats', icon: PieChart, label: t('stats') },
    { id: 'history', icon: History, label: t('history') },
    { id: 'settings', icon: Settings, label: t('settings') },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white/[0.05] backdrop-blur-[12px] border-t border-white/10 pb-safe shadow-[0_-10px_30px_rgba(0,0,0,0.3)]">
      <div className="flex justify-around items-center h-20 px-6 max-w-xl mx-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center w-16 h-full transition-all duration-500 relative group ${isActive ? 'text-purple-400' : 'text-[#CBD5E1]/60 hover:text-white'}`}
            >
              {isActive && (
                <motion.div 
                  layoutId="activeTabGlow"
                  className="absolute -top-1 w-12 h-1 bg-purple-500 rounded-full blur-[4px] opacity-50"
                />
              )}
              <div className={`p-2 rounded-xl transition-all duration-500 ${isActive ? 'bg-purple-500/10' : 'group-hover:bg-white/5'}`}>
                <Icon className={`w-6 h-6 transition-all duration-500 ${isActive ? 'drop-shadow-[0_0_12px_rgba(168,85,247,0.8)] scale-110' : 'scale-100'}`} />
              </div>
              <span className={`text-[11px] font-bold uppercase tracking-widest mt-1 transition-all duration-500 ${isActive ? 'opacity-100 transform translate-y-0' : 'opacity-60 transform translate-y-0.5'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
