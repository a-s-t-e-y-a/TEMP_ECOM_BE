# Delhivery API Integration

This document explains the Delhivery API integration for order tracking and delivery management in the Akku Ka Chasma application.

## Overview

The Delhivery integration allows the application to:
1. Create waybills when orders are confirmed
2. Track delivery status in real-time
3. Provide customers with delivery tracking information
4. Manage delivery partner information

## API Token

**Current Token:** `6eb87d4200be3d069890a33934153333f21c97f7`

## Features Implemented

### 1. Waybill Creation
- Automatically creates a waybill when an order status is changed to "confirmed"
- Stores waybill number, tracking URL, and delivery partner information
- Sets estimated delivery date (5 days from confirmation)

### 2. Order Tracking
- Public endpoint to track orders by order ID
- Integrates with Delhivery tracking API
- Displays real-time delivery status

### 3. Database Schema Updates
Added new fields to the Order model:
- `waybill_number`: Delhivery waybill number
- `tracking_url`: Direct link to tracking page
- `delivery_partner`: Name of delivery partner (e.g., "Delhivery")
- `estimated_delivery`: Estimated delivery date
- `actual_delivery`: Actual delivery date

## API Endpoints

### Backend Endpoints

#### 1. Create Waybill
```
POST /api/delhivery/create-waybill
```
Creates a new waybill for order delivery.

#### 2. Track Delivery
```
GET /api/delhivery/track/:waybillNumber
```
Tracks delivery status using waybill number.

#### 3. Cancel Waybill
```
POST /api/delhivery/cancel-waybill
```
Cancels a waybill if needed.

#### 4. Track Order (Public)
```
GET /api/orders/track/:orderId
```
Public endpoint to track order by order ID.

### Delhivery API Endpoints

#### 1. Order Tracking
```
GET https://track.delhivery.com/api/v1/packages/json/?waybill={waybill_number}&ref_ids={order_id}
```
Tracks delivery status using waybill number and order ID.

#### 2. Staging Environment
```
GET https://staging-express.delhivery.com/api/v1/packages/json/?waybill={waybill_number}&ref_ids={order_id}
```
Staging environment for testing.

**Reference:** [Delhivery Order Tracking Documentation](https://one.delhivery.com/developer-portal/document/b2c/detail/order-tracking)

### Frontend Endpoints

#### Track Order Page
```
GET /track-order
```
Public page where customers can enter their order number to track delivery.

## Integration Flow

### 1. Order Confirmation Flow
```
Order Created → Order Confirmed → Waybill Created → Tracking Info Stored
```

1. Admin confirms an order
2. System automatically creates a Delhivery waybill
3. Waybill number and tracking URL are stored in the order
4. Estimated delivery date is set

### 2. Customer Tracking Flow
```
Customer Enters Order ID → System Fetches Order → Delhivery Tracking → Display Results
```

1. Customer visits `/track-order`
2. Enters their order number
3. System fetches order details and waybill information
4. If waybill exists, fetches real-time tracking from Delhivery
5. Displays comprehensive tracking information

## Configuration

### Environment Variables
Add to your `.env` file:
```env
DELHIVERY_API_TOKEN=6eb87d4200be3d069890a33934153333f21c97f7
```

### Pickup Details
The system uses the following pickup details:
- **Name:** Akku Ka Chasma
- **Phone:** 9999899998
- **Address:** Jeevanbhima Nagar Main Road (29)
- **City:** Bangalore
- **State:** Karnataka
- **Pincode:** 560075

## Current Implementation Status

### ✅ Completed
- Database schema updates
- Delhivery service implementation
- Order tracking integration
- Frontend tracking page
- Waybill creation on order confirmation
- Public tracking endpoint

### 🔄 In Progress
- Real Delhivery API integration (tracking API implemented, waybill creation pending)
- Error handling and retry mechanisms
- Webhook integration for status updates

### 📋 TODO
- Configure actual Delhivery API endpoints
- Implement webhook handling for real-time updates
- Add delivery status notifications
- Implement waybill cancellation
- Add delivery partner selection

## Testing

### Test Waybill Creation
```bash
# Test the waybill creation endpoint
curl -X POST http://localhost:3000/api/delhivery/create-waybill \
  -H "Content-Type: application/json" \
  -d '{
    "user": {
      "name": "John Doe",
      "phone_number": "9876543210",
      "email": "john@example.com"
    },
    "address": {
      "address": "123 Main Street",
      "city": "Mumbai",
      "state": "Maharashtra",
      "zip_code": "400001",
      "country": "India"
    },
    "order_items": [
      {
        "product_name": "Eyewear Product",
        "quantity": 1,
        "price": 1500
      }
    ],
    "pricing": {
      "total": 1500
    }
  }'
```

### Test Order Tracking
```bash
# Test the order tracking endpoint
curl http://localhost:3000/api/orders/track/ORDER_ID_HERE

# Test Delhivery tracking API directly
curl --request GET \
  --url 'https://track.delhivery.com/api/v1/packages/json/?waybill=WAYBILL_NUMBER&ref_ids=ORDER_ID' \
  --header 'Authorization: Token 6eb87d4200be3d069890a33934153333f21c97f7' \
  --header 'Content-Type: application/json'
```

## Frontend Usage

### Track Order Page
Customers can visit `/track-order` and enter their order number to get:
- Order status and timeline
- Delivery information (waybill number, delivery partner)
- Real-time tracking status
- Customer and address information

### Admin Order Management
Admins can see delivery information in the order details page:
- Waybill number
- Tracking URL
- Delivery partner
- Estimated delivery date

## Error Handling

The system includes comprehensive error handling:
- API failures don't block order processing
- Graceful fallbacks for tracking information
- User-friendly error messages
- Logging for debugging

## Security Considerations

- Public tracking endpoint only exposes necessary information
- Customer data is protected
- API tokens are stored securely
- Input validation on all endpoints

## Future Enhancements

1. **Real-time Updates**: Implement webhooks for live status updates
2. **Multiple Carriers**: Support for other delivery partners
3. **SMS Notifications**: Send tracking updates via SMS
4. **Email Notifications**: Send tracking updates via email
5. **Delivery Scheduling**: Allow customers to schedule deliveries
6. **Return Management**: Handle return shipments

## Support

For issues with the Delhivery integration:
1. Check the application logs for error messages
2. Verify the API token is valid
3. Ensure the order has a valid delivery address
4. Contact the development team for technical support

## API Documentation Reference

For detailed Delhivery API documentation, visit:
https://one.delhivery.com/developer-portal/documents/b2c/ 