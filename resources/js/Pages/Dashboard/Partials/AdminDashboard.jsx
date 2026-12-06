import { useEffect, useState } from 'react';
import Chart from 'react-apexcharts';
import StatCard from '@/Components/StatCard';

export default function AdminDashboard({ data }) {
    const [isDark, setIsDark] = useState(() => (
        typeof document !== 'undefined' && document.documentElement.getAttribute('data-bs-theme') === 'dark'
    ));

    useEffect(() => {
        const root = document.documentElement;
        const observer = new MutationObserver(() => {
            setIsDark(root.getAttribute('data-bs-theme') === 'dark');
        });
        observer.observe(root, { attributes: true, attributeFilter: ['data-bs-theme'] });
        return () => observer.disconnect();
    }, []);

    const formatCurrency = (val) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
    const labelColor = isDark ? '#94a3b8' : '#64748b';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

    const baseChartConfig = {
        theme: { mode: isDark ? 'dark' : 'light' },
        grid: { borderColor: gridColor },
        tooltip: { theme: isDark ? 'dark' : 'light' },
    };

    const revenueChartOptions = {
        ...baseChartConfig,
        chart: { type: 'line', height: 300, toolbar: { show: false }, background: 'transparent' },
        stroke: { curve: 'smooth', width: 3 },
        colors: ['#435ebe'],
        xaxis: {
            categories: data.revenue_trend.categories,
            labels: { style: { colors: labelColor } },
        },
        yaxis: {
            labels: {
                style: { colors: labelColor },
                formatter: (val) => formatCurrency(val),
            },
        },
        tooltip: {
            theme: isDark ? 'dark' : 'light',
            y: { formatter: (val) => formatCurrency(val) },
        },
        dataLabels: { enabled: false },
    };

    const occupancyChartOptions = {
        ...baseChartConfig,
        chart: { type: 'area', height: 300, toolbar: { show: false }, background: 'transparent' },
        stroke: { curve: 'smooth', width: 2 },
        fill: { opacity: 0.3 },
        colors: ['#5ddab4'],
        xaxis: {
            categories: data.occupancy_trend.categories,
            labels: { style: { colors: labelColor } },
        },
        yaxis: {
            max: 100,
            min: 0,
            labels: {
                style: { colors: labelColor },
                formatter: (val) => `${val}%`,
            },
        },
        tooltip: {
            theme: isDark ? 'dark' : 'light',
            y: { formatter: (val) => `${val}%` },
        },
        dataLabels: { enabled: false },
    };

    return (
        <div>
            <div className="row g-3 mb-4">
                <StatCard title="Tingkat Hunian" value={`${data.occupancy_rate}%`} color="primary" icon="bi-building" cols="col-12 col-md-4" />
                <StatCard title="Pendapatan Hari Ini" value={formatCurrency(data.revenue_today)} color="success" icon="bi-cash-stack" cols="col-12 col-md-4" />
                <StatCard title="Tamu Aktif" value={data.active_guests} color="info" icon="bi-people" cols="col-12 col-md-4" />
                <StatCard title="Kamar Tersedia (VC)" value={data.available_rooms} color="primary" icon="bi-door-open" cols="col-12 col-md-4" />
                <StatCard title="Reservasi Baru" value={data.new_reservations} color="warning" icon="bi-calendar-plus" cols="col-12 col-md-4" />
                <StatCard title="Kamar OOO / OOS" value={data.ooo_rooms} color="danger" icon="bi-tools" cols="col-12 col-md-4" />
            </div>

            <div className="row g-4">
                <div className="col-md-6">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-header bg-transparent border-0 pt-4 pb-0">
                            <h5 className="mb-0 fw-bold">Tren Pendapatan (7 Hari Terakhir)</h5>
                        </div>
                        <div className="card-body">
                            <Chart options={revenueChartOptions} series={[{ name: 'Pendapatan', data: data.revenue_trend.data }]} type="line" height={300} />
                        </div>
                    </div>
                </div>
                <div className="col-md-6">
                    <div className="card border-0 shadow-sm h-100">
                        <div className="card-header bg-transparent border-0 pt-4 pb-0">
                            <h5 className="mb-0 fw-bold">Tren Hunian (7 Hari Terakhir)</h5>
                        </div>
                        <div className="card-body">
                            <Chart options={occupancyChartOptions} series={[{ name: 'Tingkat Hunian', data: data.occupancy_trend.data }]} type="area" height={300} />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
