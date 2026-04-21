import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import { useCategories } from '@/src/hooks/useCategories';
import { auth } from '@/src/lib/firebase';
import { useLanguage } from '@/src/lib/i18n';

interface EditCategoryModalProps {
  category: string | null;
  onClose: (newName?: string) => void;
}

export function EditCategoryModal({ category, onClose }: EditCategoryModalProps) {
  const [name, setName] = useState(category || '');
  const [loading, setLoading] = useState(false);
  const { renameCategory } = useCategories(auth.currentUser?.uid);
  const { t } = useLanguage();

  if (!category) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(t('categoryExists'));
      return;
    }

    if (name.trim() === category) {
      onClose();
      return;
    }

    setLoading(true);
    try {
      const success = await renameCategory(category, name.trim());
      if (success) {
        toast.success(t('categoryUpdated') || 'Kategoria u përditësua');
        onClose(name.trim());
      } else {
        toast.error(t('categoryExists'));
      }
    } catch (error) {
      toast.error(t('errorUpdating'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      >
        <motion.div 
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="w-full max-w-sm bg-[#1E293B] border border-[rgba(255,255,255,0.08)] rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] p-6 relative"
        >
          <button 
            onClick={() => onClose()}
            className="absolute top-4 right-4 text-[#CBD5E1] hover:text-white transition-colors p-2"
          >
            <X className="w-5 h-5" />
          </button>
          
          <h2 className="text-xl font-bold text-white mb-6">{t('editCategory') || 'Ndrysho Kategorinë'}</h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('categoryName')}
                className="h-14 text-base rounded-2xl bg-[#0F172A]/50 border-[rgba(255,255,255,0.08)] text-white focus-visible:ring-purple-500 focus-visible:shadow-[0_0_15px_rgba(128,0,255,0.3)] transition-all"
              />
            </div>
            <Button type="submit" className="w-full h-14 text-lg font-semibold rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white border-none shadow-[0_8px_20px_rgba(128,0,255,0.3)] hover:shadow-[0_8px_25px_rgba(128,0,255,0.5)] active:scale-[0.98] transition-all duration-300" disabled={loading}>
              {loading ? t('saving') : t('saveChanges')}
            </Button>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
