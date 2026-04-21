import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Moon, CreditCard, Globe, FileText, Settings2, Info, ChevronRight, User, Shield } from 'lucide-react';
import { ExportPDF } from './ExportPDF';
import { useLanguage } from '@/src/lib/i18n';

export function SettingsView() {
  const { language, setLanguage, privacyMode, setPrivacyMode, t } = useLanguage();

  const SectionTitle = ({ icon: Icon, title }: { icon: any, title: string }) => (
    <div className="flex items-center gap-2 mb-3 px-1">
      <Icon className="w-4 h-4 text-purple-400 opacity-80" />
      <h3 className="text-xs font-bold text-[#CBD5E1] uppercase tracking-[0.1em]">{title}</h3>
    </div>
  );

  return (
    <div className="space-y-8 pb-12">
      <h2 className="text-2xl font-bold text-white mb-8">{t('settings')}</h2>
      
      {/* Reports Section */}
      <section>
        <SectionTitle icon={FileText} title={t('reports')} />
        <ExportPDF />
      </section>

      {/* Preferences Section */}
      <section>
        <SectionTitle icon={Settings2} title={t('preferences')} />
        <Card className="bg-white/[0.04] backdrop-blur-[12px] border border-white/10 rounded-[2rem] p-2 shadow-[0_10px_30px_rgba(0,0,0,0.3)] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
          <CardContent className="p-2 space-y-1">
            {/* Language */}
            <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-xl">
                  <Globe className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <Label className="text-white font-medium">{t('language')}</Label>
                  <p className="text-[#CBD5E1]/60 text-[10px]">{t('selectAppLanguage')}</p>
                </div>
              </div>
              <Select value={language} onValueChange={(val: any) => setLanguage(val)}>
                <SelectTrigger className="w-[120px] h-9 rounded-xl bg-[#0F172A]/50 border-white/10 text-white focus:ring-purple-500 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1E293B] border-white/10 text-white rounded-xl">
                  <SelectItem value="sq">Shqip</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="de">Deutsch</SelectItem>
                  <SelectItem value="it">Italiano</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="h-px bg-white/5 mx-4" />

            {/* Currency */}
            <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-xl">
                  <CreditCard className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <Label className="text-white font-medium">{t('currency')}</Label>
                  <p className="text-[#CBD5E1]/60 text-[10px]">Euro (€)</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-white/20" />
            </div>

            <div className="h-px bg-white/5 mx-4" />

            {/* Dark Mode */}
            <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-xl">
                  <Moon className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <Label className="text-white font-medium">{t('darkMode')}</Label>
                  <p className="text-[#CBD5E1]/60 text-[10px]">{t('system')}</p>
                </div>
              </div>
              <Switch defaultChecked disabled />
            </div>

            <div className="h-px bg-white/5 mx-4" />

            {/* Privacy Mode */}
            <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-xl">
                  <Shield className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <Label className="text-white font-medium">{t('privacyMode')}</Label>
                  <p className="text-[#CBD5E1]/60 text-[10px]">{t('hideAmounts')}</p>
                </div>
              </div>
              <Switch checked={privacyMode} onCheckedChange={setPrivacyMode} />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Notifications Section */}
      <section>
        <SectionTitle icon={Bell} title={t('notifications')} />
        <Card className="bg-white/[0.04] backdrop-blur-[12px] border border-white/10 rounded-[2rem] p-2 shadow-[0_10px_30px_rgba(0,0,0,0.3)] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
          <CardContent className="p-2">
            <div className="flex items-center justify-between p-4 rounded-2xl hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-xl">
                  <Bell className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <Label className="text-white font-medium">{t('notifications')}</Label>
                  <p className="text-[#CBD5E1]/60 text-[10px]">{t('getExpenseNotifications')}</p>
                </div>
              </div>
              <Switch defaultChecked />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* About Section */}
      <section>
        <SectionTitle icon={Info} title={t('about')} />
        <Card className="bg-white/[0.04] backdrop-blur-[12px] border border-white/10 rounded-[2rem] p-2 shadow-[0_10px_30px_rgba(0,0,0,0.3)] relative overflow-hidden before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent">
          <CardContent className="p-2 space-y-1">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-xl">
                  <Info className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <Label className="text-white font-medium">{t('version')}</Label>
                  <p className="text-[#CBD5E1]/60 text-[10px]">1.2.1 Stable Build</p>
                </div>
              </div>
              <span className="text-[10px] font-bold text-purple-400 bg-purple-400/10 px-2 py-1 rounded-lg border border-purple-400/20 uppercase">Latest</span>
            </div>
            
            <div className="h-px bg-white/5 mx-4" />

            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-500/20 rounded-xl">
                  <User className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <Label className="text-white font-medium">Developer</Label>
                  <p className="text-[#CBD5E1]/60 text-[10px]">Xhelil Gashi</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
