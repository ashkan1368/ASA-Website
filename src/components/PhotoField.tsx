import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useLocalization } from '../i18n/LocalizationContext';

/**
 * Admin photo field (Phase 6): upload to the public `site-media`
 * storage bucket (public read, admin-only write — see
 * ASA-fix-phase6-cms.sql) or paste an image URL. The stored value is
 * always a plain URL string, so public sections need no storage
 * knowledge and a pasted external URL works the same way.
 */

const inputCls =
  'w-full bg-[var(--asa-bg)] border border-white/15 focus:border-[var(--asa-gold)] px-3 py-2 text-xs text-[var(--asa-ink)] outline-none';
const labelCls = 'text-[var(--asa-muted)] block mb-1 text-[11px]';

export const PhotoField: React.FC<{
  label: string;
  value: string;
  onChange: (url: string) => void;
}> = ({ label, value, onChange }) => {
  const { t } = useLocalization();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [failed, setFailed] = useState(false);

  const upload = async (file: File) => {
    setUploading(true);
    setFailed(false);
    try {
      const ext = (file.name.split('.').pop() || 'jpg')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 8);
      const path = `uploads/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 10)}.${ext || 'jpg'}`;
      const { error } = await supabase.storage
        .from('site-media')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from('site-media').getPublicUrl(path);
      onChange(data.publicUrl);
    } catch {
      setFailed(true);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex items-start gap-3">
        {value.trim() !== '' ? (
          <img
            src={value}
            alt=""
            className="w-16 h-16 object-cover border border-white/15 shrink-0 bg-[var(--asa-bg)]"
          />
        ) : (
          <div className="w-16 h-16 border border-dashed border-white/20 shrink-0 flex items-center justify-center text-[var(--asa-muted)]">
            <ImagePlus className="w-5 h-5" />
          </div>
        )}
        <div className="flex-1 space-y-2 min-w-0">
          <input
            type="url"
            dir="ltr"
            value={value}
            placeholder="https://…"
            onChange={(e) => onChange(e.target.value)}
            className={inputCls}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="px-3 py-1.5 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[var(--asa-gold)] text-[var(--asa-ink)] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {uploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--asa-gold)]" />
              ) : (
                <ImagePlus className="w-3.5 h-3.5 text-[var(--asa-gold)]" />
              )}
              <span>
                {uploading ? t('admin.photo.uploading') : t('admin.photo.upload')}
              </span>
            </button>
            {value.trim() !== '' && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-3 py-1.5 text-xs bg-[var(--asa-bg)] border border-white/15 hover:border-[#C85A5A] text-[var(--asa-muted)] flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('admin.photo.remove')}</span>
              </button>
            )}
            <span className="text-[11px] text-[var(--asa-muted)]">
              {t('admin.photo.hint')}
            </span>
          </div>
          {failed && (
            <p className="text-[11px] text-[#C85A5A]">{t('admin.photo.error')}</p>
          )}
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
    </div>
  );
};
