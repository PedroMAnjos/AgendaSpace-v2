import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { User, Lock, Bell, Shield, Save, AlertTriangle, KeyRound, Laptop, Smartphone, CheckCircle2, XCircle, Send, RefreshCw, BellOff, Info, Sun, Moon, Monitor } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { updateMyProfile, getMyPreferences, updateMyPreferences, UserPreferences } from '@/lib/users.api';
import { 
  isPushSupported, 
  getBrowserPushPermission, 
  getLocalPushSubscription, 
  enablePushOnCurrentDevice, 
  disablePushOnCurrentDevice, 
  getDeviceSubscriptions, 
  sendTestPush,
  BrowserPushPermission,
  DevicePushSubscription
} from '@/lib/push.api';
import { 
  changeEmailInit, changeEmailConfirm, 
  resendVerification, 
  getSecurityStatus,
  enable2FAInit, enable2FAConfirm,
  disable2FAInit, disable2FAConfirm,
  regenerateRecoveryInit, regenerateRecoveryConfirm,
  changePasswordInit, changePasswordConfirm
} from '@/lib/auth.api';
import { useToast } from '@/hooks/use-toast';
import { FileUpload } from '@/components/ui/file-upload';
import { useFileUpload } from '@/hooks/useFileUpload';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from "@/components/ui/dialog";
import { useTheme } from 'next-themes';

function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const options = [
    {
      value: 'light' as const,
      label: t('settings.preferences.themeLight'),
      icon: Sun,
      description: t('settings.preferences.themeLightDesc'),
    },
    {
      value: 'dark' as const,
      label: t('settings.preferences.themeDark'),
      icon: Moon,
      description: t('settings.preferences.themeDarkDesc'),
    },
    {
      value: 'system' as const,
      label: t('settings.preferences.themeSystem'),
      icon: Monitor,
      description: t('settings.preferences.themeSystemDesc'),
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {options.map(({ value, label, icon: Icon, description }) => {
        const isActive = theme === value;
        return (
          <button
            key={value}
            onClick={() => setTheme(value)}
            className={`relative flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all duration-200 cursor-pointer hover:bg-muted/50 ${
              isActive
                ? 'border-primary bg-primary/5 shadow-sm'
                : 'border-border bg-background'
            }`}
          >
            {isActive && (
              <div className="absolute top-2 right-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
              </div>
            )}
            <div className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
              isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            }`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="text-center">
              <p className={`text-sm font-medium ${
                isActive ? 'text-primary' : 'text-foreground'
              }`}>{label}</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-tight">{description}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default function Settings() {
  const { user, refreshUser } = useAuth();
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const { uploadFile, uploading } = useFileUpload();
  
  const [profileData, setProfileData] = useState({
    fullName: user?.fullName || '',
    bio: user?.bio || '',
    phone: user?.phone || '',
    avatarUrl: user?.avatarUrl || ''
  });

  const [securityStatus, setSecurityStatus] = useState({ isTwoFactorEnabled: false, recoveryCodesRemaining: 0 });
  const [preferences, setPreferences] = useState<UserPreferences>({
    emailNotifications: true,
    emailBookings: true,
    emailReminders: true,
    loginAlerts: true,
    pushNotifications: false,
    marketingConsent: false,
    showPhone: false,
    hideFromFeed: false,
  });

  const [browserPermission, setBrowserPermission] = useState<BrowserPushPermission>('default');
  const [isDeviceSubscribed, setIsDeviceSubscribed] = useState(false);
  const [deviceSubscriptions, setDeviceSubscriptions] = useState<DevicePushSubscription[]>([]);
  const [pushLoading, setPushLoading] = useState(false);

  const checkPushState = React.useCallback(async () => {
    const perm = getBrowserPushPermission();
    setBrowserPermission(perm);

    if (perm === 'granted') {
      const sub = await getLocalPushSubscription();
      setIsDeviceSubscribed(!!sub);
    } else {
      setIsDeviceSubscribed(false);
    }

    try {
      const subs = await getDeviceSubscriptions();
      setDeviceSubscriptions(subs);
    } catch {
      // Ignora erro se não autenticado ainda
    }
  }, []);

  const fetchSecurityAndPrefs = async () => {
    try {
      const [secRes, prefRes] = await Promise.all([
        getSecurityStatus(),
        getMyPreferences()
      ]);
      setSecurityStatus(secRes);
      setPreferences(prefRes);
    } catch {}
  };

  useEffect(() => {
    if (user) {
      setProfileData({
        fullName: user.fullName || '',
        bio: user.bio || '',
        phone: user.phone || '',
        avatarUrl: user.avatarUrl || ''
      });
      fetchSecurityAndPrefs();
      checkPushState();
    }
  }, [user, checkPushState]);

  const handleEnableDevicePush = async () => {
    setPushLoading(true);
    try {
      await enablePushOnCurrentDevice();
      setPreferences(prev => ({ ...prev, pushNotifications: true }));
      await checkPushState();
      toast({
        title: "Notificações Push Ativadas",
        description: "Este dispositivo agora está inscrito e receberá alertas em segundo plano.",
      });
    } catch (err: any) {
      await checkPushState();
      toast({
        title: "Não foi possível ativar",
        description: err.message || "Falha ao ativar notificações push.",
        variant: "destructive",
      });
    } finally {
      setPushLoading(false);
    }
  };

  const handleDisableDevicePush = async () => {
    setPushLoading(true);
    try {
      await disablePushOnCurrentDevice();
      await checkPushState();
      toast({
        title: "Push Desativado neste Dispositivo",
        description: "Este dispositivo não receberá mais notificações push.",
      });
    } catch (err: any) {
      toast({
        title: "Erro ao desativar",
        description: err.message || "Falha ao desativar assinatura local.",
        variant: "destructive",
      });
    } finally {
      setPushLoading(false);
    }
  };

  const handleSendTestPush = async () => {
    setPushLoading(true);
    try {
      await sendTestPush();
      toast({
        title: "Notificação de Teste Enviada",
        description: "Se o navegador permitir segundo plano, o alerta aparecerá no sistema operacional.",
      });
    } catch (err: any) {
      toast({
        title: "Erro no teste de Push",
        description: err.response?.data?.message || err.message || "Falha ao disparar teste.",
        variant: "destructive",
      });
    } finally {
      setPushLoading(false);
    }
  };

  // General states for Dialogs
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [step, setStep] = useState<'INIT' | 'CONFIRM' | 'SUCCESS'>('INIT');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [useRecovery, setUseRecovery] = useState(false);

  const resetDialogStates = () => {
    setPassword('');
    setCode('');
    setChallengeId('');
    setStep('INIT');
    setUseRecovery(false);
  };

  // Profile Save
  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      let updatedData: any = {
        fullName: profileData.fullName,
        bio: profileData.bio,
        phone: profileData.phone,
      };

      if (avatarFile && user?.id) {
        const avatarUrl = await uploadFile(avatarFile, 'avatars');
        if (avatarUrl) {
          updatedData.avatarUrl = avatarUrl;
          setProfileData(prev => ({ ...prev, avatarUrl }));
        }
      }

      await updateMyProfile(updatedData);
      setAvatarFile(null);
      await refreshUser();
      toast({ title: "Perfil atualizado", description: "Suas informações foram salvas com sucesso." });
    } catch (error: any) {
      toast({ title: "Erro ao salvar", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      await resendVerification(user.email);
      toast({ title: "Email reenviado", description: "Verifique sua caixa de entrada." });
    } catch (error) {
      toast({ title: "Erro", description: "Falha ao reenviar o email.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Change Email
  const [emailChangeOpen, setEmailChangeOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const handleChangeEmailInit = async () => {
    setLoading(true);
    try {
      const res = await changeEmailInit(newEmail, password);
      if (res.status === 'MFA_REQUIRED') {
        setChallengeId(res.challengeId!);
        setStep('CONFIRM');
      } else {
        toast({ title: "Sucesso", description: res.message });
        setEmailChangeOpen(false);
        resetDialogStates();
      }
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };
  const handleChangeEmailConfirm = async () => {
    setLoading(true);
    try {
      const res = await changeEmailConfirm(challengeId, code);
      toast({ title: "Sucesso", description: res.message });
      setEmailChangeOpen(false);
      resetDialogStates();
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Change Password
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const handleChangePasswordInit = async () => {
    setLoading(true);
    try {
      const res = await changePasswordInit(password, newPassword);
      if (res.status === 'MFA_REQUIRED') {
        setChallengeId(res.challengeId!);
        setStep('CONFIRM');
      } else {
        toast({ title: "Sucesso", description: res.message });
        setPasswordOpen(false);
        resetDialogStates();
        setNewPassword('');
      }
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };
  const handleChangePasswordConfirm = async () => {
    setLoading(true);
    try {
      const res = await changePasswordConfirm({ 
        challengeId, 
        code: useRecovery ? undefined : code, 
        recoveryCode: useRecovery ? code : undefined 
      });
      toast({ title: "Sucesso", description: res.message });
      setPasswordOpen(false);
      resetDialogStates();
      setNewPassword('');
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Enable 2FA
  const [enable2FAOpen, setEnable2FAOpen] = useState(false);
  const handleEnable2FAInit = async () => {
    setLoading(true);
    try {
      const res = await enable2FAInit(password);
      setChallengeId(res.challengeId);
      setStep('CONFIRM');
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };
  const handleEnable2FAConfirm = async () => {
    setLoading(true);
    try {
      const res = await enable2FAConfirm(challengeId, code);
      setRecoveryCodes(res.recoveryCodes);
      setStep('SUCCESS');
      fetchSecurityAndPrefs();
      refreshUser();
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Disable 2FA
  const [disable2FAOpen, setDisable2FAOpen] = useState(false);
  const handleDisable2FAInit = async () => {
    setLoading(true);
    try {
      const res = await disable2FAInit(password);
      setChallengeId(res.challengeId);
      setStep('CONFIRM');
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };
  const handleDisable2FAConfirm = async () => {
    setLoading(true);
    try {
      await disable2FAConfirm({
        challengeId,
        code: useRecovery ? undefined : code,
        recoveryCode: useRecovery ? code : undefined
      });
      toast({ title: "Sucesso", description: '2FA desativado.' });
      setDisable2FAOpen(false);
      resetDialogStates();
      fetchSecurityAndPrefs();
      refreshUser();
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  // Regenerate Recovery
  const [regenOpen, setRegenOpen] = useState(false);
  const handleRegenInit = async () => {
    setLoading(true);
    try {
      const res = await regenerateRecoveryInit(password);
      setChallengeId(res.challengeId);
      setStep('CONFIRM');
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };
  const handleRegenConfirm = async () => {
    setLoading(true);
    try {
      const res = await regenerateRecoveryConfirm({
        challengeId,
        code: useRecovery ? undefined : code,
        recoveryCode: useRecovery ? code : undefined
      });
      setRecoveryCodes(res.recoveryCodes);
      setStep('SUCCESS');
      fetchSecurityAndPrefs();
    } catch (error: any) {
      toast({ title: "Erro", description: error.response?.data?.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{t('settings.title', 'Configurações')}</h1>
          <p className="text-muted-foreground mt-1">{t('settings.subtitle', 'Gerencie suas preferências e configurações da conta')}</p>
        </div>

        {user && !user.isVerified && (
          <div className="rounded-md border border-amber-500/30 dark:border-amber-500/40 bg-amber-500/10 dark:bg-amber-500/15 p-4 mb-6 transition-colors">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <div>
              <h3 className="text-sm font-medium text-amber-950 dark:text-amber-200">{t('settings.accountNotVerified', 'Sua conta não está verificada')}</h3>
              <p className="mt-1 text-sm text-amber-900/85 dark:text-amber-300/85">
                {t('settings.accountNotVerifiedDesc', 'Para acessar todas as funcionalidades da plataforma, você precisa verificar seu endereço de email ({user.email}).')}
              </p>
              <div className="mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResendVerification}
                  disabled={loading}
                  className="border-amber-500/30 hover:bg-amber-500/10 dark:hover:bg-amber-500/20 text-foreground transition-colors"
                >
                  {loading ? 'Enviando...' : t('settings.resendVerification', 'Reenviar email de confirmação')}
                </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile">{t('settings.tabs.profile', 'Perfil')}</TabsTrigger>
            <TabsTrigger value="notifications">{t('settings.tabs.notifications', 'Notificações')}</TabsTrigger>
            <TabsTrigger value="security">{t('settings.tabs.security', 'Segurança')}</TabsTrigger>
            <TabsTrigger value="preferences">{t('settings.tabs.preferences', 'Preferências')}</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="space-y-6">
            <Card>
                <CardHeader>
                  <CardTitle className="flex items-center"><User className="mr-2 h-5 w-5" /> {t('settings.profile.title', 'Informações do Perfil')}</CardTitle>
                  <CardDescription>{t('settings.profile.desc', 'Atualize suas informações pessoais e dados de contato')}</CardDescription>
                </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <Avatar className="h-20 w-20">
                      {(profileData.avatarUrl || avatarFile) && (
                        <AvatarImage src={avatarFile ? URL.createObjectURL(avatarFile) : profileData.avatarUrl} alt="Avatar" />
                      )}
                      <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                        {profileData.fullName ? profileData.fullName.split(' ').map(n=>n[0]).join('').toUpperCase() : 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="space-y-2">
                      <h3 className="text-lg font-medium">{t('settings.profile.avatar.title', 'Foto do Perfil')}</h3>
                      <p className="text-sm text-muted-foreground">{t('settings.profile.avatar.desc', 'Escolha uma imagem para seu perfil. Recomendamos imagens quadradas.')}</p>
                    </div>
                  </div>
                  <FileUpload accept="image/*" maxSize={5} onFileSelect={setAvatarFile} preview={avatarFile ? URL.createObjectURL(avatarFile) : undefined} label={t('settings.profile.avatar.upload', 'Upload de Avatar')} />
                </div>
                <Separator />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="full_name">{t('settings.profile.fullName', 'Nome Completo')}</Label>
                    <Input id="full_name" value={profileData.fullName} onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">{t('settings.profile.phone', 'Telefone')}</Label>
                    <Input id="phone" value={profileData.phone} onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })} placeholder="+55 (11) 99999-9999" />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="bio">{t('settings.profile.bio', 'Biografia')}</Label>
                    <Textarea id="bio" value={profileData.bio} onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })} placeholder={t('settings.profile.bioPlaceholder', 'Conte um pouco sobre você...')} rows={3} />
                  </div>
                </div>
                <Button onClick={handleSaveProfile} disabled={loading || uploading}>
                  <Save className="mr-2 h-4 w-4" /> {(loading || uploading) ? 'Salvando...' : t('settings.profile.save', 'Salvar Alterações')}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <Card>
                <CardHeader>
                  <CardTitle className="flex items-center"><Shield className="mr-2 h-5 w-5" /> {t('settings.security.title', 'Configurações de Segurança')}</CardTitle>
                  <CardDescription>{t('settings.security.desc', 'Proteja sua conta e atualize suas credenciais')}</CardDescription>
                </CardHeader>
              <CardContent className="space-y-6">
                
                {/* Email Change */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Email atual</Label>
                    <div className="flex items-center gap-3">
                      <Input value={user?.email || ''} readOnly className="max-w-md bg-muted text-muted-foreground" />
                      <Dialog open={emailChangeOpen} onOpenChange={(o) => { setEmailChangeOpen(o); if(!o) resetDialogStates(); }}>
                        <DialogTrigger asChild><Button variant="outline">{t('settings.security.changeEmail', 'Alterar Email')}</Button></DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>{t('settings.security.changeEmail', 'Alterar Email')}</DialogTitle>
                            <DialogDescription>
                              {step === 'INIT' ? t('settings.security.changeEmailInitDesc', 'Por segurança, precisamos da sua senha atual.') : t('settings.security.changeEmailConfirmDesc', 'Insira o código enviado.')}
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4 py-4">
                            {step === 'INIT' ? (
                              <>
                                <div className="space-y-2">
                                  <Label>{t('settings.security.newEmail', 'Novo Email')}</Label>
                                  <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                  <Label>{t('settings.security.currentPassword', 'Senha Atual')}</Label>
                                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                                </div>
                              </>
                            ) : (
                              <div className="space-y-2">
                                <Label>{t('settings.security.verificationCode', 'Código de Verificação (2FA)')}</Label>
                                <Input type="text" value={code} onChange={(e) => setCode(e.target.value)} />
                              </div>
                            )}
                          </div>
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setEmailChangeOpen(false)}>{t('common.cancel', 'Cancelar')}</Button>
                            <Button onClick={step === 'INIT' ? handleChangeEmailInit : handleChangeEmailConfirm} disabled={loading}>
                              {loading ? 'Processando...' : t('common.confirm', 'Confirmar')}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                    {user?.isVerified ? <p className="text-xs text-success">{t('settings.security.emailVerified', 'Endereço verificado.')}</p> : <p className="text-xs text-warning">{t('settings.security.emailPending', 'Aguardando verificação.')}</p>}
                  </div>
                </div>

                <Separator />
                
                {/* 2FA Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                    <Label>{t('settings.security.twoFactor.title', 'Autenticação de Dois Fatores (2FA por Email)')}</Label>
                    <p className="text-sm text-muted-foreground">
                      {t('settings.security.twoFactor.desc', 'Adiciona uma camada extra de segurança exigindo um código enviado por email.')}
                    </p>
                    </div>
                    {securityStatus.isTwoFactorEnabled ? (
                      <Dialog open={disable2FAOpen} onOpenChange={(o) => { setDisable2FAOpen(o); if(!o) resetDialogStates(); }}>
                        <DialogTrigger asChild><Button variant="destructive">{t('settings.security.disable2FA', 'Desativar')}</Button></DialogTrigger>
                        <DialogContent>
                          <DialogHeader><DialogTitle>{t('settings.security.disable2FATitle', 'Desativar 2FA')}</DialogTitle></DialogHeader>
                          <div className="space-y-4 py-4">
                            {step === 'INIT' ? (
                              <div className="space-y-2">
                                <Label>{t('settings.security.currentPassword', 'Senha Atual')}</Label>
                                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <Label>{useRecovery ? t('settings.security.recoveryCode', 'Código de Recuperação') : t('settings.security.emailCode', 'Código (Email)')}</Label>
                                <Input type="text" value={code} onChange={(e) => setCode(e.target.value)} />
                                <button className="text-xs underline mt-2" onClick={() => setUseRecovery(!useRecovery)}>
                                  {useRecovery ? t('settings.security.useEmailCode', 'Usar código do email') : t('settings.security.useRecoveryCode', 'Usar código de recuperação')}
                                </button>
                              </div>
                            )}
                          </div>
                          <DialogFooter>
                            <Button onClick={step === 'INIT' ? handleDisable2FAInit : handleDisable2FAConfirm} disabled={loading}>{t('common.confirm', 'Confirmar')}</Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    ) : (
                      <Dialog open={enable2FAOpen} onOpenChange={(o) => { setEnable2FAOpen(o); if(!o) resetDialogStates(); }}>
                        <DialogTrigger asChild><Button>{t('settings.security.enable2FA', 'Ativar 2FA')}</Button></DialogTrigger>
                        <DialogContent className="max-w-md">
                          <DialogHeader><DialogTitle>{t('settings.security.enable2FATitle', 'Ativar 2FA')}</DialogTitle></DialogHeader>
                          <div className="space-y-4 py-4">
                            {step === 'INIT' ? (
                              <div className="space-y-2">
                                <Label>{t('settings.security.currentPassword', 'Senha Atual')}</Label>
                                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                              </div>
                            ) : step === 'CONFIRM' ? (
                              <div className="space-y-2">
                                <Label>{t('settings.security.codeSentTo', 'Código enviado para {email}', { email: user?.email })}</Label>
                                <Input type="text" value={code} onChange={(e) => setCode(e.target.value)} />
                              </div>
                            ) : (
                              <div className="space-y-4">
                                <p className="text-sm font-medium text-success">{t('settings.security.twoFactorEnabled', '2FA Ativado com sucesso!')}</p>
                                <p className="text-sm text-muted-foreground">{t('settings.security.recoveryCodesDesc', 'Guarde estes códigos de recuperação em um local seguro. Eles são mostrados apenas uma vez.')}</p>
                                <div className="grid grid-cols-2 gap-2 bg-muted p-4 rounded-md text-xs font-mono">
                                  {recoveryCodes.map(c => <div key={c}>{c}</div>)}
                                </div>
                              </div>
                            )}
                          </div>
                          <DialogFooter>
                            {step === 'SUCCESS' ? (
                              <Button onClick={() => setEnable2FAOpen(false)}>{t('common.finish', 'Concluir')}</Button>
                            ) : (
                              <Button onClick={step === 'INIT' ? handleEnable2FAInit : handleEnable2FAConfirm} disabled={loading}>
                                {step === 'INIT' ? t('common.advance', 'Avançar') : t('common.confirm', 'Confirmar')}
                              </Button>
                            )}
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    )}
                  </div>
                  
                  {securityStatus.isTwoFactorEnabled && (
                    <div className="pl-4 border-l-2 border-muted pt-2">
                      <p className="text-sm mb-2">Você possui {securityStatus.recoveryCodesRemaining} códigos de recuperação restantes.</p>
                      <Dialog open={regenOpen} onOpenChange={(o) => { setRegenOpen(o); if(!o) resetDialogStates(); }}>
                        <DialogTrigger asChild><Button variant="outline" size="sm"><KeyRound className="w-4 h-4 mr-2" />{t('settings.security.regenerateCodes', 'Regerar Códigos')}</Button></DialogTrigger>
                        <DialogContent>
                          <DialogHeader><DialogTitle>{t('settings.security.regenerateCodes', 'Regerar Códigos')}</DialogTitle></DialogHeader>
                          <div className="space-y-4 py-4">
                            {step === 'INIT' ? (
                              <div className="space-y-2">
                                <Label>{t('settings.security.currentPassword', 'Senha Atual')}</Label>
                                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                              </div>
                            ) : step === 'CONFIRM' ? (
                              <div className="space-y-2">
                                <Label>{useRecovery ? t('settings.security.recoveryCode', 'Código de Recuperação') : t('settings.security.emailCode', 'Código (Email)')}</Label>
                                <Input type="text" value={code} onChange={(e) => setCode(e.target.value)} />
                                <button className="text-xs underline mt-2" onClick={() => setUseRecovery(!useRecovery)}>
                                  {useRecovery ? t('settings.security.useEmailCode', 'Usar código do email') : t('settings.security.useRecoveryCode', 'Usar código de recuperação')}
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-4">
                                <p className="text-sm font-medium text-success">{t('settings.security.codesRegenerated', 'Códigos regerados!')}</p>
                                <div className="grid grid-cols-2 gap-2 bg-muted p-4 rounded-md text-xs font-mono">
                                  {recoveryCodes.map(c => <div key={c}>{c}</div>)}
                                </div>
                              </div>
                            )}
                          </div>
                          <DialogFooter>
                            {step === 'SUCCESS' ? (
                              <Button onClick={() => setRegenOpen(false)}>{t('common.finish', 'Concluir')}</Button>
                            ) : (
                              <Button onClick={step === 'INIT' ? handleRegenInit : handleRegenConfirm} disabled={loading}>
                                {step === 'INIT' ? t('common.advance', 'Avançar') : t('common.confirm', 'Confirmar')}
                              </Button>
                            )}
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Change Password */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">{t('settings.security.changePassword.title', 'Alterar Senha')}</h3>
                  <Dialog open={passwordOpen} onOpenChange={(o) => { setPasswordOpen(o); if(!o) { resetDialogStates(); setNewPassword(''); } }}>
                    <DialogTrigger asChild><Button variant="outline"><Lock className="mr-2 h-4 w-4" /> {t('settings.security.changePassword.title', 'Alterar Senha')}</Button></DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>{t('settings.security.changePassword.title', 'Alterar Senha')}</DialogTitle></DialogHeader>
                      <div className="space-y-4 py-4">
                        {step === 'INIT' ? (
                          <>
                            <div className="space-y-2">
                              <Label>{t('settings.security.currentPassword', 'Senha Atual')}</Label>
                              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                              <Label>{t('settings.security.newPassword', 'Nova Senha')}</Label>
                              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                            </div>
                          </>
                        ) : (
                          <div className="space-y-2">
                            <Label>{useRecovery ? t('settings.security.recoveryCode', 'Código de Recuperação') : t('settings.security.emailCode', 'Código (Email)')}</Label>
                            <Input type="text" value={code} onChange={(e) => setCode(e.target.value)} />
                            <button className="text-xs underline mt-2" onClick={() => setUseRecovery(!useRecovery)}>
                              {useRecovery ? t('settings.security.useEmailCode', 'Usar código do email') : t('settings.security.useRecoveryCode', 'Usar código de recuperação')}
                            </button>
                          </div>
                        )}
                      </div>
                      <DialogFooter>
                        <Button onClick={step === 'INIT' ? handleChangePasswordInit : handleChangePasswordConfirm} disabled={loading}>
                          {step === 'INIT' ? t('common.confirm', 'Confirmar') : t('common.validateCode', 'Validar Código')}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Bell className="mr-2 h-5 w-5" />
                  {t('settings.notifications.title', 'Notificações e Privacidade')}
                </CardTitle>
                <CardDescription>
                  {t('settings.notifications.desc', 'Configure como o AgendaSpace se comunica com você e com outros usuários')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{t('settings.notifications.systemEmails', 'Emails do Sistema (Geral)')}</Label>
                      <p className="text-sm text-muted-foreground">{t('settings.notifications.systemEmailsDesc', 'Receba alertas globais sobre sua conta')}</p>
                    </div>
                    <Switch 
                      checked={preferences.emailNotifications}
                      onCheckedChange={async (val) => {
                        const original = preferences.emailNotifications;
                        try {
                          setPreferences(prev => ({ ...prev, emailNotifications: val }));
                          await updateMyPreferences({ emailNotifications: val });
                        } catch (e) {
                          setPreferences(prev => ({ ...prev, emailNotifications: original }));
                          toast({ title: "Erro", description: "Falha ao salvar preferência.", variant: "destructive" });
                        }
                      }}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{t('settings.notifications.bookingEmails', 'Email de Reservas')}</Label>
                      <p className="text-sm text-muted-foreground">{t('settings.notifications.bookingEmailsDesc', 'Notificações sobre status, pagamentos e cancelamentos de reservas')}</p>
                    </div>
                    <Switch 
                      checked={preferences.emailBookings}
                      onCheckedChange={async (val) => {
                        const original = preferences.emailBookings;
                        try {
                          setPreferences(prev => ({ ...prev, emailBookings: val }));
                          await updateMyPreferences({ emailBookings: val });
                        } catch (e) {
                          setPreferences(prev => ({ ...prev, emailBookings: original }));
                          toast({ title: "Erro", description: "Falha ao salvar preferência.", variant: "destructive" });
                        }
                      }}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{t('settings.notifications.emailReminders', 'Lembretes por Email')}</Label>
                      <p className="text-sm text-muted-foreground">{t('settings.notifications.emailRemindersDesc', 'Receba um lembrete antes do início da sua reserva')}</p>
                    </div>
                    <Switch 
                      checked={preferences.emailReminders}
                      onCheckedChange={async (val) => {
                        const original = preferences.emailReminders;
                        try {
                          setPreferences(prev => ({ ...prev, emailReminders: val }));
                          await updateMyPreferences({ emailReminders: val });
                        } catch (e) {
                          setPreferences(prev => ({ ...prev, emailReminders: original }));
                          toast({ title: "Erro", description: "Falha ao salvar preferência.", variant: "destructive" });
                        }
                      }}
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{t('settings.notifications.loginAlerts', 'Avisos de Login')}</Label>
                      <p className="text-sm text-muted-foreground">{t('settings.notifications.loginAlertsDesc', 'Ser avisado ao concluir um novo login em outro dispositivo')}</p>
                    </div>
                    <Switch 
                      checked={preferences.loginAlerts}
                      onCheckedChange={async (val) => {
                        const original = preferences.loginAlerts;
                        try {
                          setPreferences(prev => ({ ...prev, loginAlerts: val }));
                          await updateMyPreferences({ loginAlerts: val });
                        } catch (e) {
                          setPreferences(prev => ({ ...prev, loginAlerts: original }));
                          toast({ title: "Erro", description: "Falha ao salvar preferência.", variant: "destructive" });
                        }
                      }}
                    />
                  </div>
                  <Separator />
                  {/* Seção Completa de Web Push */}
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label className="text-base font-semibold">{t('settings.notifications.accountPush', 'Notificações Push na Conta (Global)')}</Label>
                        <p className="text-sm text-muted-foreground">
                          {t('settings.notifications.accountPushDesc', 'Habilita ou suprime o envio de notificações push desta conta para todos os seus dispositivos cadastrados.')}
                        </p>
                      </div>
                      <Switch 
                        checked={preferences.pushNotifications}
                        onCheckedChange={async (val) => {
                          const original = preferences.pushNotifications;
                          try {
                            setPreferences(prev => ({ ...prev, pushNotifications: val }));
                            await updateMyPreferences({ pushNotifications: val });
                            toast({
                              title: val ? "Push Ativado na Conta" : "Push Desativado na Conta",
                              description: val ? "Envios de push habilitados para esta conta." : "Todos os envios opcionais de push desta conta foram suprimidos.",
                            });
                          } catch (e) {
                            setPreferences(prev => ({ ...prev, pushNotifications: original }));
                            toast({ title: "Erro", description: "Falha ao salvar preferência.", variant: "destructive" });
                          }
                        }}
                      />
                    </div>

                    {/* Status deste dispositivo específico */}
                    <div className="rounded-lg border bg-muted/30 p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Laptop className="h-5 w-5 text-primary" />
                          <span className="font-medium text-sm">{t('settings.notifications.deviceStatus', 'Status deste Dispositivo & Navegador')}</span>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={checkPushState} 
                          title="Atualizar status"
                          className="h-8 w-8 p-0"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div className="rounded-md border bg-background/50 p-3 space-y-1">
                          <span className="text-xs text-muted-foreground font-semibold block uppercase">{t('settings.notifications.browserPermission', 'Permissão do Navegador')}</span>
                          {browserPermission === 'granted' && (
                            <div className="flex items-center text-emerald-600 font-medium">
                              <CheckCircle2 className="h-4 w-4 mr-1.5" />
                              {t('settings.notifications.permissionGranted', 'Permissão Concedida')}
                            </div>
                          )}
                          {browserPermission === 'denied' && (
                            <div className="flex items-center text-rose-600 font-medium">
                              <XCircle className="h-4 w-4 mr-1.5" />
                              {t('settings.notifications.permissionBlocked', 'Bloqueado pelo Navegador')}
                            </div>
                          )}
                          {browserPermission === 'default' && (
                            <div className="flex items-center text-amber-600 font-medium">
                              <Info className="h-4 w-4 mr-1.5" />
                              {t('settings.notifications.permissionPending', 'Pendente (solicitado ao ativar)')}
                            </div>
                          )}
                          {browserPermission === 'unsupported' && (
                            <div className="flex items-center text-zinc-500 font-medium">
                              <AlertTriangle className="h-4 w-4 mr-1.5" />
                              {t('settings.notifications.pushUnsupported', 'Push Não Suportado')}
                            </div>
                          )}
                        </div>

                        <div className="rounded-md border bg-background/50 p-3 space-y-1">
                          <span className="text-xs text-muted-foreground font-semibold block uppercase">{t('settings.notifications.deviceSubscription', 'Inscrição deste Dispositivo')}</span>
                          {isDeviceSubscribed ? (
                            <div className="flex items-center text-emerald-600 font-medium">
                              <CheckCircle2 className="h-4 w-4 mr-1.5" />
                              {t('settings.notifications.subscribedActive', 'Inscrito e Ativo')}
                            </div>
                          ) : (
                            <div className="flex items-center text-muted-foreground">
                              <BellOff className="h-4 w-4 mr-1.5" />
                              {t('settings.notifications.notSubscribed', 'Não Inscrito Neste Dispositivo')}
                            </div>
                          )}
                        </div>
                      </div>

                      {browserPermission === 'denied' && (
                        <div className="text-xs text-rose-600 bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-md flex items-start space-x-2">
                          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>
                            {t('settings.notifications.blockedDesc', 'As notificações foram bloqueadas no seu navegador. Para ativá-las, acesse as permissões do site nas configurações do navegador e altere para Permitir.')}
                          </span>
                        </div>
                      )}

                      {browserPermission === 'unsupported' && (
                        <div className="text-xs text-amber-600 bg-amber-500/10 border border-amber-500/20 p-2.5 rounded-md flex items-start space-x-2">
                          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>
                            Este navegador não oferece suporte à Push API ou está em um modo privado estrito que restringe Service Workers.
                          </span>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1">
                          {!isDeviceSubscribed ? (
                            <Button
                              size="sm"
                              disabled={pushLoading || browserPermission === 'unsupported' || browserPermission === 'denied'}
                              onClick={handleEnableDevicePush}
                            >
                              <Bell className="h-4 w-4 mr-2" />
                              {pushLoading ? 'Ativando...' : t('settings.notifications.enableDevice', 'Ativar Notificações neste Dispositivo')}
                            </Button>
                          ) : (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={pushLoading}
                                onClick={handleDisableDevicePush}
                              >
                                <BellOff className="h-4 w-4 mr-2" />
                                {pushLoading ? 'Desativando...' : t('settings.notifications.disableDevice', 'Desativar neste Dispositivo')}
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={pushLoading}
                                onClick={handleSendTestPush}
                              >
                                <Send className="h-4 w-4 mr-2" />
                                {pushLoading ? 'Disparando...' : t('settings.notifications.sendTest', 'Enviar Push de Teste')}
                              </Button>
                            </>
                          )}
                      </div>
                    </div>

                    {/* Dispositivos cadastrados */}
                    {deviceSubscriptions.length > 0 && (
                      <div className="space-y-2 pt-1">
                        <Label className="text-xs text-muted-foreground uppercase font-semibold">{t('settings.notifications.linkedDevices', 'Dispositivos Vinculados à Sua Conta ({{count}})', { count: deviceSubscriptions.length })}</Label>
                        <div className="space-y-1.5">
                          {deviceSubscriptions.map(sub => (
                            <div key={sub.id} className="flex items-center justify-between text-xs p-2 rounded-md border bg-background">
                              <div className="flex items-center space-x-2">
                                <Smartphone className="h-4 w-4 text-muted-foreground" />
                                <span className="font-medium">{sub.deviceInfo}</span>
                              </div>
                                  <span className="text-muted-foreground">
                                    {t('settings.notifications.connectedAt', 'Conectado em {{date}}', { date: new Date(sub.createdAt).toLocaleDateString('pt-BR') })}
                                  </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Informações técnicas e compatibilidade */}
                    <div className="text-xs text-muted-foreground bg-muted/20 p-3 rounded-md space-y-1 border">
                      <p><strong>• {t('settings.notifications.tech.https', 'HTTPS e Suporte:')}</strong> {t('settings.notifications.tech.httpsDesc', 'Notificações Web Push via Push API exigem HTTPS no ambiente publicado (ou localhost em desenvolvimento). Compatível com Chrome, Edge, Firefox e Safari 16+.')}</p>
                      <p><strong>• {t('settings.notifications.tech.background', 'Execução em Segundo Plano:')}</strong> {t('settings.notifications.tech.backgroundDesc', 'Em navegadores compatíveis, os avisos chegam mesmo com a aba fechada, desde que o sistema operacional e o navegador permitam processos em segundo plano sem restrição severa de bateria.')}</p>
                      <p><strong>• {t('settings.notifications.tech.security', 'Segurança e Privacidade:')}</strong> {t('settings.notifications.tech.securityDesc', 'O Service Worker não armazena tokens JWT nem faz cache de dados confidenciais do usuário. Cliques abrem exclusivamente rotas internas autorizadas.')}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>{t('settings.preferences.marketing', 'Novidades e Comunicação')}</Label>
                      <p className="text-sm text-muted-foreground">{t('settings.preferences.marketingDesc', 'Desejo receber comunicados não essenciais e melhorias da plataforma')}</p>
                    </div>
                    <Switch 
                      checked={preferences.marketingConsent}
                      onCheckedChange={async (val) => {
                        const original = preferences.marketingConsent;
                        try {
                          setPreferences(prev => ({ ...prev, marketingConsent: val }));
                          await updateMyPreferences({ marketingConsent: val });
                        } catch (e) {
                          setPreferences(prev => ({ ...prev, marketingConsent: original }));
                          toast({ title: "Erro", description: "Falha ao salvar preferência.", variant: "destructive" });
                        }
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="preferences" className="space-y-6">
            <Card>
                <CardHeader>
                  <CardTitle>{t('settings.preferences.title', 'Preferências do Sistema')}</CardTitle>
                  <CardDescription>{t('settings.preferences.desc', 'Personalize a aparência e o idioma da interface')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Tema */}
                  <div className="space-y-3">
                    <Label className="text-sm font-medium">{t('settings.preferences.theme', 'Tema da Interface')}</Label>
                    <p className="text-sm text-muted-foreground">{t('settings.preferences.themeDesc', 'Escolha entre tema claro, escuro ou automático do sistema')}</p>
                    <ThemeSelector />
                  </div>
                  <Separator />
                  {/* Idioma */}
                  <div className="space-y-2">
                    <Label>{t('settings.preferences.language', 'Idioma')}</Label>
                    <select
                      value={i18n.resolvedLanguage || i18n.language?.split('-')[0] || 'pt'}
                      onChange={(e) => i18n.changeLanguage(e.target.value)}
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background text-foreground"
                    >
                      <option value="pt">{t('languages.pt')}</option>
                      <option value="en">{t('languages.en')}</option>
                      <option value="es">{t('languages.es')}</option>
                    </select>
                  </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}