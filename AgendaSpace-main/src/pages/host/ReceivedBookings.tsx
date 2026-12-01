import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import { ptBR, enUS, es } from 'date-fns/locale';
import { Calendar, Clock, DollarSign, Search, CheckCircle2, XCircle, Building2, User, Check, Ban } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { fetchHostBookings, updateBookingStatus, Booking, BookingStatus } from '@/lib/bookings.api';
import { getAbsoluteImageUrl } from '@/lib/api';
import { SpaceImage } from '@/components/spaces/SpaceImage';

/**
 * Página "Reservas Recebidas" (/host/bookings)
 * Permite que anfitriões acompanhem e aprovem reservas feitas pelos clientes em seus espaços anunciados.
 */
export default function ReceivedBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();

  const dateLocale = i18n.language.startsWith('en') ? enUS : i18n.language.startsWith('es') ? es : ptBR;

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const data = await fetchHostBookings();
      setBookings(data || []);
    } catch (error: any) {
      toast({
        title: t('bookings.errorLoadingReceived'),
        description: error.response?.data?.message || error.message || t('bookings.errorLoadingReceivedDesc'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (bookingId: string, payload: any) => {
    setActionInProgress(bookingId);
    try {
      await updateBookingStatus(bookingId, payload);
      toast({
        title: t('bookings.statusUpdated'),
        description: t('bookings.bookingUpdated'),
      });
      await loadBookings();
    } catch (error: any) {
      toast({
        title: t('bookings.errorUpdating'),
        description: error.response?.data?.message || error.message || t('bookings.errorUpdatingDesc'),
        variant: 'destructive',
      });
    } finally {
      setActionInProgress(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case 'CONFIRMED':
        return <Badge className="bg-emerald-600/90 text-white">{t('status.confirmed')}</Badge>;
      case 'PENDING':
        return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border border-amber-500/30">{t('status.pending')}</Badge>;
      case 'COMPLETED':
        return <Badge variant="outline" className="text-muted-foreground">{t('status.completed')}</Badge>;
      case 'CANCELLED':
        return <Badge variant="destructive">{t('status.cancelled')}</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status.toUpperCase()) {
      case 'CONFIRMED':
        return t('status.confirmed');
      case 'PENDING':
        return t('status.pending');
      case 'COMPLETED':
        return t('status.completed');
      case 'CANCELLED':
        return t('status.cancelled');
      default:
        return status;
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      booking.user?.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.space?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      booking.notes?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      booking.status.toUpperCase() === statusFilter.toUpperCase();

    return matchesSearch && matchesStatus;
  });

  const groupedBookings = filteredBookings.reduce((acc, booking) => {
    const spaceId = booking.space?.id || 'deleted-space';
    if (!acc[spaceId]) {
      acc[spaceId] = {
        space: booking.space,
        bookings: []
      };
    }
    acc[spaceId].bookings.push(booking);
    return acc;
  }, {} as Record<string, { space: any, bookings: Booking[] }>);

  const sortedGroups = Object.values(groupedBookings).sort((a, b) => {
    const pendingA = a.bookings.filter(bk => bk.status === 'PENDING').length;
    const pendingB = b.bookings.filter(bk => bk.status === 'PENDING').length;
    if (pendingA !== pendingB) return pendingB - pendingA;
    return (a.space?.name || '').localeCompare(b.space?.name || '');
  });

  const pendingCount = bookings.filter((b) => b.status === 'PENDING').length;
  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;
  const totalRevenue = bookings
    .filter((b) => b.status === 'CONFIRMED' || b.status === 'COMPLETED')
    .reduce((acc, curr) => acc + Number(curr.totalPrice), 0);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {t('bookings.receivedTitle')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('bookings.receivedSubtitle')}
          </p>
        </div>

        {/* Resumo Métricas */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t('bookings.pendingConfirmation')}</CardTitle>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingCount}</div>
              <p className="text-xs text-muted-foreground">{t('bookings.pendingAction')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t('bookings.confirmedBookings')}</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{confirmedCount}</div>
              <p className="text-xs text-muted-foreground">{t('bookings.readyForUse')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t('bookings.estimatedRevenue')}</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {totalRevenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </div>
              <p className="text-xs text-muted-foreground">{t('bookings.revenueDesc')}</p>
            </CardContent>
          </Card>
        </div>

        {/* Barra de Filtro e Busca */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/50" />
            <Input
              placeholder={t('bookings.searchBookings')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px] text-sm">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('bookings.allStatuses')}</SelectItem>
                <SelectItem value="PENDING">{t('bookings.pendingFilter')}</SelectItem>
                <SelectItem value="CONFIRMED">{t('bookings.confirmedFilter')}</SelectItem>
                <SelectItem value="COMPLETED">{t('bookings.completedFilter')}</SelectItem>
                <SelectItem value="CANCELLED">{t('bookings.cancelledFilter')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Lista de Reservas Recebidas */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 rounded-md border border-border/60 bg-muted/30 animate-pulse" />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <Card className="py-16 text-center">
            <CardContent className="flex flex-col items-center justify-center gap-3">
              <Building2 className="h-10 w-10 text-muted-foreground/40" />
              <div className="text-base font-medium">{t('bookings.noReceived')}</div>
              <p className="text-sm text-muted-foreground max-w-md">
                {searchTerm || statusFilter !== 'all'
                  ? t('bookings.noReceivedFilter')
                  : t('bookings.noReceivedEmpty')}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {sortedGroups.map((group) => {
              const space = group.space;
              const img = space?.images?.[0]?.url || space?.imageUrl || (space as any)?.image_url;

              return (
                <Card key={space?.id || 'deleted'} className="overflow-hidden border border-border/70">
                  {/* Cabeçalho do Card (Espaço) */}
                  <div className="bg-muted/40 p-4 border-b border-border/70 flex items-center gap-4">
                    <div className="w-12 h-12 shrink-0 rounded overflow-hidden border">
                      <SpaceImage
                        src={img}
                        alt={space?.name || t('spaces.space')}
                        containerClassName="w-full h-full bg-muted flex items-center justify-center"
                        iconClassName="h-5 w-5 text-muted-foreground"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base text-foreground truncate">
                        {space?.name || t('bookings.deletedSpace')}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {group.bookings.length} {group.bookings.length === 1 ? t('bookings.bookingSingular') : t('bookings.bookingPlural')}
                      </p>
                    </div>
                  </div>

                  {/* Lista de Reservas do Espaço */}
                  <div className="divide-y divide-border/60">
                    {group.bookings
                      .sort((a, b) => new Date(a.startDatetime).getTime() - new Date(b.startDatetime).getTime())
                      .map((booking) => {
                        const start = new Date(booking.startDatetime);
                        const end = new Date(booking.endDatetime);
                        const isPending = booking.status.toUpperCase() === 'PENDING';
                        const isConfirmed = booking.status.toUpperCase() === 'CONFIRMED';
                        const isBusy = actionInProgress === booking.id;
                        
                        let cancelLabel = null;
                        if (booking.status === 'CANCELLED' && booking.cancellationReason === 'UNPAID_AT_START') {
                          cancelLabel = t('bookings.cancelUnpaid');
                        }

                        return (
                          <div key={booking.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/10 transition-colors">
                            <div className="space-y-2 flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                {getStatusBadge(booking.status)}
                                {isPending && (
                                  <span className="text-[10px] sm:text-xs font-medium text-amber-600 bg-amber-100/50 px-2 py-0.5 rounded-full border border-amber-200">
                                    {booking.approvalStatus !== 'APPROVED' ? t('bookings.awaitingApproval') : t('bookings.awaitingPayment')}
                                  </span>
                                )}
                                {cancelLabel && (
                                  <span className="text-[10px] sm:text-xs font-medium text-destructive bg-destructive/10 px-2 py-0.5 rounded-full border border-destructive/20">
                                    {cancelLabel}
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1.5 font-medium text-foreground">
                                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                                  {booking.user?.fullName || t('bookings.guest')} ({booking.user?.email})
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <Calendar className="h-3.5 w-3.5" />
                                  {format(start, 'PPP', { locale: dateLocale })}
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <Clock className="h-3.5 w-3.5" />
                                  {format(start, 'HH:mm')} - {format(end, 'HH:mm')}
                                </span>
                                <span className="flex items-center gap-1.5 font-medium text-foreground">
                                  <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                                  {Number(booking.totalPrice).toLocaleString('pt-BR', {
                                    style: 'currency',
                                    currency: 'BRL',
                                  })}
                                </span>
                              </div>

                              {booking.notes && (
                                <p className="text-xs text-muted-foreground/80 italic">
                                  "{booking.notes}"
                                </p>
                              )}
                            </div>

                            {/* Ações do Anfitrião */}
                            <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                              {isPending && (
                                <>
                                  {booking.approvalStatus !== 'APPROVED' && (
                                    <Button
                                      size="sm"
                                      disabled={isBusy}
                                      onClick={() => handleUpdateStatus(booking.id, { approvalStatus: 'APPROVED' })}
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs h-8"
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      {t('bookings.approve')}
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={isBusy}
                                    onClick={() => handleUpdateStatus(booking.id, { approvalStatus: 'REJECTED' })}
                                    className="text-destructive hover:bg-destructive/10 gap-1.5 text-xs h-8"
                                  >
                                    <Ban className="h-3.5 w-3.5" />
                                    {t('bookings.reject')}
                                  </Button>
                                </>
                              )}

                              {isConfirmed && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    disabled={isBusy}
                                    onClick={() => handleUpdateStatus(booking.id, { status: 'COMPLETED' })}
                                    className="gap-1.5 text-xs h-8"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {t('bookings.complete')}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    disabled={isBusy}
                                    onClick={() => handleUpdateStatus(booking.id, { status: 'CANCELLED' })}
                                    className="text-destructive hover:bg-destructive/10 text-xs h-8"
                                  >
                                    {t('common.cancel')}
                                  </Button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>

        )}
      </div>
    </AppLayout>
  );
}
