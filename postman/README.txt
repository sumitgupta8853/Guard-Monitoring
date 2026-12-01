Guard Monitor Postman
1 Import collection+environment
2 Select env Guard Monitor - Local
3 npm start then Auth>Admin Login (saves adminToken)
4 Create Company (saves companyId) [super admin only]
5 Create Site (saves siteId) - pass companyId in body for super admin
6 Create Guard (saves guardId) - pass companyId in body for super admin
7 Auth>Company Admin Login (saves companyAdminToken, companyAdminId)
8 Guard Login (saves guardToken)
9 photo rows: set Type=File, Select Files, pick jpg/png
10 Socket.IO: auth:{token} admin gets alert/guard:update/attendance:start/attendance:end guard gets warning

NEW ENDPOINTS (Admin - Companies folder):
  GET    /api/admin/companies     - list companies (super admin = all, regular = own)
  POST   /api/admin/companies     - create a company
  POST   /api/admin/admins        - create a company-scoped admin (pass companyId)

SUPER ADMIN vs COMPANY ADMIN:
  - admin/admin123 is the super admin (sees all companies, all sites, all guards)
  - Company admins are created via POST /api/admin/admins with a companyId
  - Regular admin can only see/create sites/guards in their own company

