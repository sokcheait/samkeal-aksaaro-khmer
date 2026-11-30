import {
    LayoutDashboard,
    Users,
    ShoppingCart,
    DollarSign,
    TrendingUp,
    TrendingDown,
    Activity,
    CalendarDays,
    ArrowUpRight,
    MoreHorizontal,
    Clock,
    CheckCircle2,
} from 'lucide-react';

const stats = [
    {
        title: 'Total Revenue',
        value: '$45,231.89',
        change: '+20.1%',
        positive: true,
        icon: DollarSign,
        description: 'from last month',
    },
    {
        title: 'Total Users',
        value: '2,350',
        change: '+15.2%',
        positive: true,
        icon: Users,
        description: 'from last month',
    },
    {
        title: 'Total Orders',
        value: '1,245',
        change: '+12.5%',
        positive: true,
        icon: ShoppingCart,
        description: 'from last month',
    },
    {
        title: 'Active Sessions',
        value: '573',
        change: '-4.3%',
        positive: false,
        icon: Activity,
        description: 'from last month',
    },
];

export default function Dashboard() {
    return (
        <main className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">

                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                            <LayoutDashboard size={16} />
                            <span>Overview</span>
                        </div>

                        <h1 className="mt-2 text-2xl font-bold text-gray-900">
                            Dashboard
                        </h1>

                        <p className="mt-1 text-sm text-gray-500">
                            Welcome back! Here's what's happening today.
                        </p>
                    </div>

                    <button className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
                        <CalendarDays size={17} />
                        Last 30 days
                    </button>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {stats.map((stat) => {
                        const Icon = stat.icon;

                        return (
                            <div
                                key={stat.title}
                                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                            >
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-gray-500">
                                        {stat.title}
                                    </p>

                                    <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                                        <Icon size={20} />
                                    </div>
                                </div>

                                <h2 className="mt-4 text-2xl font-bold text-gray-900">
                                    {stat.value}
                                </h2>

                                <div className="mt-2 flex items-center gap-2 text-xs">
                                    <span
                                        className={`inline-flex items-center gap-1 font-semibold ${
                                            stat.positive
                                                ? 'text-green-600'
                                                : 'text-red-600'
                                        }`}
                                    >
                                        {stat.positive ? (
                                            <TrendingUp size={14} />
                                        ) : (
                                            <TrendingDown size={14} />
                                        )}

                                        {stat.change}
                                    </span>

                                    <span className="text-gray-400">
                                        {stat.description}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>

            </div>
        </main>
    );
}
