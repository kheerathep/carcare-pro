import { useRef, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Grip,
  Lock,
  LogOut,
  Moon,
  RefreshCw,
  Settings2,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import Modal from '../components/ui/Modal';
import { supabase } from '../lib/supabase';
import { uploadToBucket } from '../services/api';
import { useAppStore } from '../store/useAppStore';
import { useAuthStore } from '../store/useAuthStore';
import { getUserDisplayName } from '../utils/formatters';

export default function Settings() {
  const navigate = useNavigate();
  const session = useAuthStore((state) => state.session);
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const signOut = useAuthStore((state) => state.signOut);

  const theme = useAppStore((state) => state.theme);
  const toggleTheme = useAppStore((state) => state.toggleTheme);
  const isDarkMode = theme === 'dark';

  const user = session?.user;
  const userEmail = user?.email || '';
  const meta = (user?.user_metadata || {}) as Record<string, unknown>;
  const displayName = getUserDisplayName(user);
  const phoneNumber = typeof meta.phone_number === 'string' ? meta.phone_number : '';
  const avatarUrl = typeof meta.avatar_url === 'string' ? meta.avatar_url : null;

  // Modals
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isPasswordOpen, setIsPasswordOpen] = useState(false);
  const [isPinOpen, setIsPinOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Profile form
  const [editName, setEditName] = useState(displayName);
  const [editPhone, setEditPhone] = useState(phoneNumber);
  const [profileFile, setProfileFile] = useState<File | null>(null);
  const [profilePreview, setProfilePreview] = useState<string | null>(avatarUrl);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd0, setShowPwd0] = useState(false);
  const [showPwd1, setShowPwd1] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);

  const handleOpenProfile = () => {
    setEditName(displayName);
    setEditPhone(phoneNumber);
    setProfilePreview(avatarUrl);
    setProfileFile(null);
    setIsProfileOpen(true);
  };

  const handleProfileFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileFile(file);
    setProfilePreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;
    try {
      setIsSaving(true);
      let finalAvatarUrl = avatarUrl;

      if (profileFile) {
        finalAvatarUrl = await uploadToBucket('avatars', user.id, profileFile, {
          upsert: true,
          maxSizeMB: 0.4,
          maxWidthOrHeight: 800,
        });
      }

      const { error: authErr } = await supabase.auth.updateUser({
        data: {
          full_name: editName.trim(),
          phone_number: editPhone.trim(),
          avatar_url: finalAvatarUrl,
        },
      });
      if (authErr) throw authErr;

      const { error: profileErr } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name: editName.trim(),
        phone_number: editPhone.trim(),
        avatar_url: finalAvatarUrl,
        updated_at: new Date().toISOString(),
      });
      if (profileErr) {
        console.error('Error syncing public.profiles:', profileErr);
      }

      await initializeAuth();
      toast.success('อัปเดตโปรไฟล์เรียบร้อยแล้ว');
      setIsProfileOpen(false);
    } catch (error) {
      console.error(error);
      toast.error('ไม่สามารถอัปเดตโปรไฟล์ได้');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) return toast.error('กรุณากรอกรหัสผ่านปัจจุบัน');
    if (newPassword.length < 8) return toast.error('รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร');
    if (newPassword !== confirmPassword) return toast.error('รหัสผ่านใหม่ไม่ตรงกัน');

    try {
      setIsSaving(true);
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: currentPassword,
      });
      if (verifyErr) {
        toast.error('รหัสผ่านปัจจุบันไม่ถูกต้อง');
        return;
      }

      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      toast.success('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setIsPasswordOpen(false);
    } catch {
      toast.error('ไม่สามารถเปลี่ยนรหัสผ่านได้');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const passwordStrength =
    newPassword.length === 0 ? 0 : newPassword.length < 6 ? 30 : newPassword.length < 8 ? 60 : 100;
  const strengthColor =
    passwordStrength < 50 ? 'bg-rose-500' : passwordStrength < 80 ? 'bg-amber-500' : 'bg-emerald-500';
  const strengthText =
    passwordStrength < 50 ? 'อ่อน' : passwordStrength < 80 ? 'ปานกลาง' : 'ปลอดภัยดี';

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-[fadeIn_0.3s_ease-out]">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
          ตั้งค่าระบบ
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          จัดการข้อมูลโปรไฟล์ ความปลอดภัย และธีมการแสดงผล
        </p>
      </div>

      {/* Profile Section */}
      <section className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-7 shadow-sm space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-primary-600 dark:text-primary-400">
            <User size={21} />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">โปรไฟล์ผู้ใช้</h2>
          </div>
          <button
            type="button"
            onClick={handleOpenProfile}
            className="h-9 px-4 rounded-xl bg-primary-50 hover:bg-primary-100 dark:bg-primary-500/15 text-primary-700 dark:text-primary-300 text-xs sm:text-sm font-semibold transition-colors"
          >
            แก้ไขโปรไฟล์
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-slate-100 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 mx-auto sm:mx-0">
            {avatarUrl ? (
              <img src={avatarUrl} alt="โปรไฟล์" className="w-full h-full object-cover" />
            ) : (
              <User size={38} className="text-slate-400" />
            )}
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                ชื่อแสดงผล
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 truncate">
                {displayName}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                เบอร์โทรศัพท์
              </p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-0.5">
                {phoneNumber || '-'}
              </p>
            </div>
            <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                อีเมลบัญชี
              </p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-0.5 truncate">
                {userEmail}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-7 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
          <Shield size={21} />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">ความปลอดภัย</h2>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-blue-100 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                <Lock size={20} />
              </div>
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white">เปลี่ยนรหัสผ่าน</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  อัปเดตรหัสผ่านบัญชีเพื่อความปลอดภัย
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsPasswordOpen(true)}
              className="w-full h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              เปลี่ยนรหัสผ่าน
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Grip size={20} />
              </div>
              <div>
                <p className="font-bold text-sm text-slate-900 dark:text-white">รหัส PIN 6 หลัก</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  เปลี่ยนรหัสสำหรับปลดล็อกเข้าใช้งานแอป
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsPinOpen(true)}
              className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition-colors"
            >
              เปลี่ยนรหัส PIN
            </button>
          </div>
        </div>
      </section>

      {/* Preferences */}
      <section className="bg-white dark:bg-slate-900/90 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-7 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 text-violet-600 dark:text-violet-400">
          <Settings2 size={21} />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">การแสดงผล</h2>
        </div>

        <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center gap-3">
            {isDarkMode ? (
              <Moon size={19} className="text-indigo-400" />
            ) : (
              <Sun size={19} className="text-amber-500" />
            )}
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {isDarkMode ? 'โหมดกลางคืน (Dark Mode)' : 'โหมดสว่าง (Light Mode)'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ปรับโทนสีของหน้าจอให้สบายตา
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isDarkMode}
            onClick={toggleTheme}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
              isDarkMode ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-600'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                isDarkMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Sign out */}
      <div className="flex justify-center pt-2 pb-6">
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="h-11 px-8 rounded-2xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 text-sm font-bold inline-flex items-center gap-2 transition-colors"
        >
          <LogOut size={18} />
          ออกจากระบบ
        </button>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        title="แก้ไขโปรไฟล์"
        subtitle="ระบบจะย่อขนาดรูปโปรไฟล์ให้อัตโนมัติ"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setIsProfileOpen(false)}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="profile-form"
              disabled={isSaving}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSaving ? <RefreshCw size={15} className="animate-spin" /> : null}
              <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกโปรไฟล์'}</span>
            </button>
          </div>
        }
      >
        <form id="profile-form" onSubmit={(e) => void handleSaveProfile(e)} className="space-y-5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleProfileFileChange}
            className="hidden"
          />
          <div className="flex flex-col items-center gap-2">
            <div className="relative w-24 h-24">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-slate-100 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                {profilePreview ? (
                  <img src={profilePreview} alt="ตัวอย่าง" className="w-full h-full object-cover" />
                ) : (
                  <User size={36} className="text-slate-400" />
                )}
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 bg-primary-600 hover:bg-primary-700 text-white rounded-full shadow-md border-2 border-white dark:border-slate-900"
              >
                <Camera size={14} />
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              ชื่อแสดงผล
            </label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              เบอร์โทรศัพท์
            </label>
            <input
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        isOpen={isPasswordOpen}
        onClose={() => setIsPasswordOpen(false)}
        title="เปลี่ยนรหัสผ่าน"
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setIsPasswordOpen(false)}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="pwd-form"
              disabled={isSaving || !currentPassword || !newPassword}
              className="flex-1 h-11 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold disabled:opacity-50"
            >
              {isSaving ? 'กำลังบันทึก...' : 'บันทึกรหัสผ่าน'}
            </button>
          </div>
        }
      >
        <form id="pwd-form" onSubmit={(e) => void handleSavePassword(e)} className="space-y-4">
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                รหัสผ่านปัจจุบัน
              </label>
              <button
                type="button"
                onClick={() => {
                  setIsPasswordOpen(false);
                  navigate('/forgot-password');
                }}
                className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
              >
                ลืมรหัสผ่าน?
              </button>
            </div>
            <div className="relative">
              <input
                type={showPwd0 ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full h-11 px-3.5 pr-11 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPwd0((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPwd0 ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)
            </label>
            <div className="relative">
              <input
                type={showPwd1 ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-3.5 pr-11 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPwd1((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPwd1 ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              ยืนยันรหัสผ่านใหม่
            </label>
            <div className="relative">
              <input
                type={showPwd2 ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 px-3.5 pr-11 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPwd2((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPwd2 ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {newPassword ? (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">ความปลอดภัย</span>
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {strengthText}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${strengthColor}`}
                  style={{ width: `${passwordStrength}%` }}
                />
              </div>
            </div>
          ) : null}
        </form>
      </Modal>

      {/* Change PIN Modal */}
      <Modal
        isOpen={isPinOpen}
        onClose={() => setIsPinOpen(false)}
        title="เปลี่ยนรหัส PIN"
        maxWidthClass="max-w-sm"
      >
        <div className="text-center space-y-5 py-2">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <Grip size={30} />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            ระบบจะพาคุณไปยืนยันรหัส PIN ปัจจุบันก่อนตั้งรหัสใหม่ 6 หลัก
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setIsPinOpen(false)}
              className="flex-1 h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => navigate('/pin-setup', { state: { action: 'change' } })}
              className="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              ไปตั้งค่า PIN
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsPinOpen(false);
              navigate('/forgot-pin');
            }}
            className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline"
          >
            ลืมรหัส PIN ใช่หรือไม่?
          </button>
        </div>
      </Modal>
    </div>
  );
}
