import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Building2, Calendar, DollarSign, Users, Plus, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { fetchAdminStats } from '@/lib/dashboard.api';
import { getAbsoluteImageUrl } from '@/lib/api';
import { SpaceImage } from '@/components/spaces/SpaceImage';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function AdminDashboard() {
  const { toast } = useToast();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalSpaces: 0,
    todayBookings: 0,
    monthlyRevenue: 0,
    activeUsers: 0,
  });
  const [recentBookings, setRecentBookings] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetchAdminStats();

        setStats({
          totalSpaces: data.totalSpaces,
          todayBookings: data.todayBookings,
          monthlyRevenue: Number(data.monthlyRevenue) || 0,
          activeUsers: data.activeUsers,
        });

        setRecentBookings(data.recentBookings || []);
      } catch (error: any) {
        toast({
          title: "Erro ao carregar dados",
          description: error.response?.data?.message || error.message,
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [toast]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              {t('dashboard.adminDashboardTitle', 'Dashboard Administrativo')}
            </h1>
            <p className="text-muted-foreground mt-1">
              {t('dashboard.adminDashboardSubtitle', 'Visão geral da gestão de espaços e reservas')}
            </p>
          </div>
          <Link to="/admin/spaces">
            <Button className="btn-shimmer shadow-sm hover:shadow-md hover:shadow-primary/20">
              <Plus className="mr-2 h-4 w-4" />
              {t('dashboard.newSpace', 'Novo Espaço')}
            </Button>
          </Link>
        </div>

        {/* Stats Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <div className="h-4 bg-muted rounded animate-pulse"></div>
                  <div className="h-4 w-4 bg-muted rounded animate-pulse"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-8 bg-muted rounded animate-pulse mb-2"></div>
                  <div className="h-3 bg-muted rounded animate-pulse w-20"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="spotlight-card border-border/80">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard.totalSpaces', 'Total de Espaços')}</CardTitle>
                <Building2 className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalSpaces}</div>
                <p className="text-xs text-muted-foreground">{t('dashboard.totalSpacesDesc', 'Cadastrados e ativos')}</p>
              </CardContent>
            </Card>

            <Card className="spotlight-card border-border/80">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard.todayBookings', 'Reservas Hoje')}</CardTitle>
                <Calendar className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.todayBookings}</div>
                <p className="text-xs text-muted-foreground">{t('dashboard.todayDesc', 'Nos seus espaços')}</p>
              </CardContent>
            </Card>

            <Card className="spotlight-card border-border/80">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard.monthlyRevenue', 'Receita Mensal (Simulada)')}</CardTitle>
                <DollarSign className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">R$ {stats.monthlyRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                <p className="text-xs text-muted-foreground">{t('dashboard.paidDesc', 'Pagas e não canceladas')}</p>
              </CardContent>
            </Card>

            <Card className="spotlight-card border-border/80">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t('dashboard.activeUsers', 'Usuários Ativos')}</CardTitle>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.activeUsers}</div>
                <p className="text-xs text-muted-foreground">{t('dashboard.registeredOnPlatform', 'Cadastrados na plataforma')}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="spotlight-card border-border/80">
            <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="mr-2 h-5 w-5 text-primary" />
                  {t('dashboard.recentBookings', 'Reservas Recentes')}
                </CardTitle>
                <CardDescription>
                  {t('dashboard.recentBookingsDesc', 'Últimas reservas realizadas na plataforma')}
                </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="h-4 bg-muted rounded animate-pulse mb-2"></div>
                        <div className="h-3 bg-muted rounded animate-pulse w-24"></div>
                      </div>
                      <div className="text-right">
                        <div className="h-4 bg-muted rounded animate-pulse mb-1 w-16"></div>
                        <div className="h-5 bg-muted rounded animate-pulse w-20"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : recentBookings.length > 0 ? (
                <div className="space-y-4">
                  {recentBookings.map((booking) => {
                    const spaceObj = booking.space || booking.spaces;
                    const img = spaceObj?.images?.[0]?.url || spaceObj?.imageUrl || spaceObj?.image_url;

                    return (
                      <div key={booking.id} className="flex items-center justify-between p-3 border rounded-lg gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-12 h-12 shrink-0 rounded-md overflow-hidden border">
                            <SpaceImage
                              src={img}
                              alt={spaceObj?.name || 'Espaço'}
                              containerClassName="w-full h-full bg-muted flex items-center justify-center"
                              iconClassName="h-6 w-6 text-muted-foreground"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium truncate">{spaceObj?.name || 'Espaço'}</p>
                            <p className="text-sm text-muted-foreground truncate">{booking.user?.fullName || booking.profiles?.full_name || t('common.userDefault', 'Usuário')}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-medium">
                            {format(new Date(booking.startDatetime || booking.start_datetime), "HH:mm", { locale: ptBR })} - {format(new Date(booking.endDatetime || booking.end_datetime), "HH:mm", { locale: ptBR })}
                          </p>
                          <Badge 
                            variant={String(booking.status).toUpperCase() === 'CONFIRMED' ? 'default' : String(booking.status).toUpperCase() === 'PENDING' ? 'secondary' : 'outline'}
                            className="text-xs"
                          >
                            {String(booking.status).toUpperCase() === 'CONFIRMED' ? t('booking.confirmed', 'Confirmado') : 
                             String(booking.status).toUpperCase() === 'PENDING' ? t('booking.pending', 'Pendente') : 
                             String(booking.status).toUpperCase() === 'COMPLETED' ? t('booking.completed', 'Realizado') : t('booking.cancelled', 'Cancelado')}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <Calendar className="mx-auto h-8 w-8 mb-2" />
                  <p>{t('dashboard.noRecentBookings', 'Nenhuma reserva recente')}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="spotlight-card border-border/80">
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="mr-2 h-5 w-5 text-primary" />
                {t('dashboard.performance', 'Desempenho')}
              </CardTitle>
              <CardDescription>
                {t('dashboard.performanceDesc', 'Estatísticas de ocupação e performance')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm">{t('dashboard.occupancyRate', 'Taxa de Ocupação')}</span>
                  <span className="font-medium">78%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full w-[78%]"></div>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm">{t('dashboard.customerSatisfaction', 'Satisfação do Cliente')}</span>
                  <span className="font-medium">4.8/5</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-success h-2 rounded-full w-[96%]"></div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm">{t('dashboard.monthlyGrowth', 'Crescimento Mensal')}</span>
                  <span className="font-medium text-success">+15%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-success h-2 rounded-full w-[60%]"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card className="spotlight-card border-border/80">
          <CardHeader>
            <CardTitle>{t('dashboard.quickActions', 'Ações Rápidas')}</CardTitle>
            <CardDescription>
              {t('dashboard.quickActionsDesc', 'Acesso rápido às principais funcionalidades')}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Link to="/admin/spaces">
                <Button variant="outline" className="h-20 flex-col gap-2 w-full hover:-translate-y-1 hover:border-primary/50 transition-all duration-200">
                  <Building2 className="h-6 w-6 text-primary" />
                  {t('dashboard.manageSpaces', 'Gerenciar Espaços')}
                </Button>
              </Link>
              <Link to="/admin/bookings">
                <Button variant="outline" className="h-20 flex-col gap-2 w-full hover:-translate-y-1 hover:border-primary/50 transition-all duration-200">
                  <Calendar className="h-6 w-6 text-primary" />
                  {t('dashboard.viewAgenda', 'Ver Agenda')}
                </Button>
              </Link>
              <Link to="/admin/users">
                <Button variant="outline" className="h-20 flex-col gap-2 w-full hover:-translate-y-1 hover:border-primary/50 transition-all duration-200">
                  <Users className="h-6 w-6 text-primary" />
                  {t('dashboard.manageUsers', 'Gerenciar Usuários')}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}