import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import dayjs from 'lib/custom-dayjs';

@Injectable()
export class DashboardService {
    constructor(private readonly prisma: PrismaService) { }

    private getDateRange(period: 'week' | 'month' | 'year') {
        const now = dayjs().utc();
        let startDate;

        switch (period) {
            case 'week':
                startDate = now.subtract(7, 'day');
                break;
            case 'month':
                startDate = now.subtract(1, 'month');
                break;
            case 'year':
                startDate = now.subtract(1, 'year');
                break;
            default:
                startDate = now.subtract(1, 'month');
        }

        return {
            startDate: startDate.toDate(),
            endDate: now.toDate(),
        };
    }

    async getOrderTrends(period: 'week' | 'month' | 'year') {
        const { startDate, endDate } = this.getDateRange(period);

        // Optimized query with better indexing and reduced data transfer
        const orders = await this.prisma.order.findMany({
            where: {
                created_at: {
                    gte: startDate,
                    lte: endDate,
                },
                deleted_at: null,
            },
            select: {
                created_at: true,
                status: true,
                pricing: {
                    select: {
                        total: true,
                    },
                },
            },
            orderBy: {
                created_at: 'asc',
            },
        });

        // Group by date with optimized processing
        const ordersByDate = orders.reduce((acc, order) => {
            const date = dayjs(order.created_at).format('YYYY-MM-DD');
            if (!acc[date]) {
                acc[date] = {
                    date,
                    count: 0,
                    revenue: 0,
                    statuses: {
                        initiated: 0,
                        confirmed: 0,
                        picked: 0,
                        delivered: 0,
                        cancelled: 0,
                    },
                };
            }
            acc[date].count++;
            if (order.pricing?.total) {
                acc[date].revenue += order.pricing.total;
            }
            acc[date].statuses[order.status]++;
            return acc;
        }, {});

        return Object.values(ordersByDate).sort((a: any, b: any) =>
            dayjs(a.date).diff(dayjs(b.date))
        );
    }

    async getCategoryTrends(period: 'week' | 'month' | 'year') {
        const { startDate, endDate } = this.getDateRange(period);

        // Optimized query with better indexing
        const orderItems = await this.prisma.orderItem.findMany({
            where: {
                order: {
                    created_at: {
                        gte: startDate,
                        lte: endDate,
                    },
                    deleted_at: null,
                },
            },
            select: {
                quantity: true,
                product_color: true,
                order: {
                    select: {
                        pricing: {
                            select: {
                                total: true,
                            },
                        },
                        order_items: {
                            select: {
                                id: true,
                            },
                        },
                    },
                },
            },
        });

        // Extract category information from product_color JSON with optimized processing
        const categoryStats = orderItems.reduce((acc, item) => {
            const productColor = item.product_color as any;
            const categoryName = productColor?.product?.category?.title || 'Uncategorized';

            if (!acc[categoryName]) {
                acc[categoryName] = {
                    name: categoryName,
                    orders: 0,
                    revenue: 0,
                    items: 0,
                };
            }

            acc[categoryName].orders++;
            acc[categoryName].items += item.quantity;
            if (item.order?.pricing?.total) {
                acc[categoryName].revenue += (item.order.pricing.total / item.order.order_items.length);
            }

            return acc;
        }, {});

        return Object.values(categoryStats).sort((a: any, b: any) => b.revenue - a.revenue);
    }

    async getRevenueTrends(period: 'week' | 'month' | 'year') {
        const { startDate, endDate } = this.getDateRange(period);

        // Optimized query with better indexing
        const orders = await this.prisma.order.findMany({
            where: {
                created_at: {
                    gte: startDate,
                    lte: endDate,
                },
                deleted_at: null,
                payment: {
                    status: 'completed',
                },
            },
            select: {
                created_at: true,
                pricing: {
                    select: {
                        total: true,
                    },
                },
            },
            orderBy: {
                created_at: 'asc',
            },
        });

        // Group by date with optimized processing
        const revenueByDate = orders.reduce((acc, order) => {
            const date = dayjs(order.created_at).format('YYYY-MM-DD');
            if (!acc[date]) {
                acc[date] = {
                    date,
                    revenue: 0,
                    orders: 0,
                    averageOrderValue: 0,
                };
            }
            acc[date].revenue += order.pricing?.total || 0;
            acc[date].orders++;
            return acc;
        }, {});

        // Calculate average order value
        Object.values(revenueByDate).forEach((day: any) => {
            day.averageOrderValue = day.orders > 0 ? day.revenue / day.orders : 0;
        });

        return Object.values(revenueByDate).sort((a: any, b: any) =>
            dayjs(a.date).diff(dayjs(b.date))
        );
    }

    async getTodaysOrders() {
        const today = dayjs().utc().startOf('day');
        const tomorrow = dayjs().utc().endOf('day');

        // Optimized query with better indexing and reduced data transfer
        const orders = await this.prisma.order.findMany({
            where: {
                created_at: {
                    gte: today.toDate(),
                    lte: tomorrow.toDate(),
                },
                deleted_at: null,
            },
            select: {
                id: true,
                created_at: true,
                status: true,
                user: {
                    select: {
                        id: true,
                        name: true,
                        avatar: true,
                    },
                },
                pricing: {
                    select: {
                        total: true,
                    },
                },
                payment: {
                    select: {
                        status: true,
                        mode: true,
                    },
                },
                order_items: {
                    select: {
                        id: true,
                        quantity: true,
                    },
                },
            },
            orderBy: {
                created_at: 'desc',
            },
            take: 10, // Limit to 10 most recent orders for better performance
        });

        return orders;
    }

    async getNotifications() {
        // For now, return a placeholder structure
        // This will be implemented later as requested
        return [
            {
                id: '1',
                type: 'order',
                title: 'New Order Received',
                message: 'Order #12345 has been placed',
                timestamp: new Date().toISOString(),
                read: false,
            },
            {
                id: '2',
                type: 'payment',
                title: 'Payment Completed',
                message: 'Payment for Order #12344 has been completed',
                timestamp: new Date(Date.now() - 3600000).toISOString(),
                read: true,
            },
        ];
    }

    async getDashboardStats() {
        // Use UTC dates to avoid timezone issues
        const today = dayjs().utc().startOf('day');
        const thisMonth = dayjs().utc().startOf('month');
        const thisYear = dayjs().utc().startOf('year');

        // Optimized parallel queries with better indexing
        const [
            todayOrders,
            monthOrders,
            yearOrders,
            todayRevenueOrders,
            monthRevenueOrders,
            yearRevenueOrders,
            totalProducts,
            totalCategories,
        ] = await Promise.all([
            // Today's orders - optimized with index on created_at
            this.prisma.order.count({
                where: {
                    created_at: {
                        gte: today.toDate(),
                    },
                    deleted_at: null,
                },
            }),
            // This month's orders
            this.prisma.order.count({
                where: {
                    created_at: {
                        gte: thisMonth.toDate(),
                    },
                    deleted_at: null,
                },
            }),
            // This year's orders
            this.prisma.order.count({
                where: {
                    created_at: {
                        gte: thisYear.toDate(),
                    },
                    deleted_at: null,
                },
            }),
            // Today's revenue orders - optimized with select
            this.prisma.order.findMany({
                where: {
                    created_at: {
                        gte: today.toDate(),
                    },
                    deleted_at: null,
                    payment: {
                        status: 'completed',
                    },
                },
                select: {
                    pricing: {
                        select: {
                            total: true,
                        },
                    },
                },
            }),
            // This month's revenue orders
            this.prisma.order.findMany({
                where: {
                    created_at: {
                        gte: thisMonth.toDate(),
                    },
                    deleted_at: null,
                    payment: {
                        status: 'completed',
                    },
                },
                select: {
                    pricing: {
                        select: {
                            total: true,
                        },
                    },
                },
            }),
            // This year's revenue orders
            this.prisma.order.findMany({
                where: {
                    created_at: {
                        gte: thisYear.toDate(),
                    },
                    deleted_at: null,
                    payment: {
                        status: 'completed',
                    },
                },
                select: {
                    pricing: {
                        select: {
                            total: true,
                        },
                    },
                },
            }),
            // Total products - optimized with index
            this.prisma.product.count(),
            // Total categories - optimized with index
            this.prisma.category.count(),
        ]);

        // Calculate revenue totals efficiently
        const calculateRevenue = (orders: any[]) => {
            return orders.reduce((total, order) => total + (order.pricing?.total || 0), 0);
        };

        return {
            orders: {
                today: todayOrders,
                month: monthOrders,
                year: yearOrders,
            },
            revenue: {
                today: calculateRevenue(todayRevenueOrders),
                month: calculateRevenue(monthRevenueOrders),
                year: calculateRevenue(yearRevenueOrders),
            },
            products: {
                total: totalProducts,
            },
            categories: {
                total: totalCategories,
            },
        };
    }
} 