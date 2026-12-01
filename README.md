# CampusMart

A simple campus marketplace using localStorage for data persistence. No backend or database required.

## Features
- **Marketplace**: Browse and buy products from campus businesses
- **Seller Dashboard**: Register your business and manage products
- **Admin Panel**: Approve or reject business registrations
- **Interactive Map**: View campus layout with turn-by-turn directions to businesses
- **Operating Hours**: Filter businesses by "Open now" (Asia/Manila timezone)

## Local Development
1. Simply open `index.html` in your browser to test.
2. Data is stored in your browser's localStorage - no setup needed!
3. Register an account and start selling.

## Admin Setup
1. Go to `/admin` to access the admin panel
2. First time: Create an admin account with email and password
3. After setup: Log in with admin credentials
4. View pending businesses and approve/reject them
5. Approved businesses can add products that appear on the storefront

## Map Setup
1. Go to `/map` to view the interactive campus map
2. Select a starting gate (Main, Side, or Back)
3. Click on business pins to see turn-by-turn directions
4. Admin mode: Click anywhere on the map to get coordinates for placing new businesses

## Adding a Business with Map Location
1. Register/log in to the seller dashboard
2. Fill in business details including operating hours and days
3. For map location:
   - Use the Map page (as admin) to click and get coordinates
   - Enter X and Y coordinates in the business form
   - Select the nearest walkway node from the dropdown
   - Add a location description (e.g., "Near the canteen entrance")
4. Save and wait for admin approval
5. Once approved, your business will appear on the map

## Vercel Deployment
1. **Push to Git**: Push this repository to GitHub, GitLab, or Bitbucket.
2. **Import to Vercel**: Import the repository in Vercel.
3. **Deploy**: Click Deploy.

**Note**: Data is stored in each user's browser localStorage. This means:
- Each user sees their own data
- Data doesn't sync between devices
- Clearing browser data will reset the app
- For production with shared data, use a real database

## Routes
- Storefront = `/`
- Seller dashboard = `/dashboard`
- Admin panel = `/admin`
- Campus map = `/map`
