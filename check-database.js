const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkDatabase() {
	try {
		console.log('🔍 Checking database contents (safe counts)...');

		// Fast counts (do not decode enum values)
		const [userCount, categoryCount, productCount, orderCount] = await Promise.all([
			prisma.user.count(),
			prisma.category.count(),
			prisma.product.count(),
			prisma.order.count(),
		]);

		console.log(`\n👥 Users: ${userCount}`);
		console.log(`📂 Categories: ${categoryCount}`);
		console.log(`🛍️ Products: ${productCount}`);
		console.log(`📦 Orders: ${orderCount}`);

		// Show small samples without enum fields
		const sampleUsers = await prisma.user.findMany({
			select: { id: true, email: true, name: true },
			take: 5,
		});
		if (sampleUsers.length) {
			console.log('\n👀 Sample Users:');
			sampleUsers.forEach(u => console.log(`  - ${u.email} (${u.name})`));
		}

		const sampleCategories = await prisma.category.findMany({
			select: { id: true, title: true, slug: true },
			take: 5,
		});
		if (sampleCategories.length) {
			console.log('\n👀 Sample Categories:');
			sampleCategories.forEach(c => console.log(`  - ${c.title} (${c.slug})`));
		}

		const sampleProducts = await prisma.product.findMany({
			select: { id: true, model_name: true, price: true },
			take: 5,
		});
		if (sampleProducts.length) {
			console.log('\n👀 Sample Products:');
			sampleProducts.forEach(p => console.log(`  - ${p.model_name} (₹${p.price})`));
		}

		const sampleOrders = await prisma.order.findMany({
			select: { id: true, status: true, waybill_number: true },
			take: 5,
		});
		if (sampleOrders.length) {
			console.log('\n👀 Sample Orders:');
			sampleOrders.forEach(o => console.log(`  - ${o.id} (${o.status}) Waybill: ${o.waybill_number || 'N/A'}`));
		}

		console.log('\n📋 Summary:');
		if (userCount > 0 && categoryCount > 0 && productCount > 0) {
			console.log('✅ Database looks populated');
		} else {
			if (!userCount) console.log('❌ Missing users');
			if (!categoryCount) console.log('❌ Missing categories');
			if (!productCount) console.log('❌ Missing products');
		}
	} catch (error) {
		console.error('❌ Error checking database:', error);
	} finally {
		await prisma.$disconnect();
	}
}

checkDatabase(); 