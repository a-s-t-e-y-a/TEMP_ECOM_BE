const axios = require('axios');

const API_BASE = 'http://localhost:8000/api';

async function createTestOrders() {
  try {
    console.log('🔧 Creating test orders through API...\n');

    // First, let's get admin user token (you'll need to login first)
    console.log('📝 Note: You need to login to admin panel first to get a valid token');
    console.log('Please login at: http://localhost:3001/admin/login');
    console.log('Then copy your auth token from browser dev tools\n');

    // Test Order 1: Frame + Lens (you'll need to create this manually)
    console.log('📦 Test Order 1: Frame + Lens Details');
    console.log('Steps to create:');
    console.log('1. Go to: http://localhost:3001');
    console.log('2. Add a product to cart with lens details');
    console.log('3. Complete checkout process');
    console.log('4. Check order details and invoice\n');

    // Test Order 2: Frame Only
    console.log('📦 Test Order 2: Frame Only');
    console.log('Steps to create:');
    console.log('1. Go to: http://localhost:3001');
    console.log('2. Add a product to cart (select "Frame Only")');
    console.log('3. Complete checkout process');
    console.log('4. Check order details and invoice\n');

    // Test Order 3: Sunglass
    console.log('📦 Test Order 3: Sunglass Order');
    console.log('Steps to create:');
    console.log('1. Go to: http://localhost:3001');
    console.log('2. Add a sunglass product to cart');
    console.log('3. Complete checkout process');
    console.log('4. Check order details and invoice\n');

    console.log('🎯 After creating each order, check:');
    console.log('- Order details page: http://localhost:3001/admin/orders/[ORDER_ID]');
    console.log('- Invoice page: http://localhost:3001/admin/orders/[ORDER_ID]/invoice');
    console.log('- Compare pricing between order details and invoice');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

createTestOrders(); 