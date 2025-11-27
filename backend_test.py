import requests
import sys
import json
from datetime import datetime

class BalanceSheetAPITester:
    def __init__(self, base_url="https://bizanalytics-12.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_data = None
        self.products = []
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=30)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text[:200]}"
                
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_user_signup(self):
        """Test user registration"""
        test_user = {
            "name": f"Test User {datetime.now().strftime('%H%M%S')}",
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Signup",
            "POST",
            "auth/signup",
            200,
            data=test_user
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_data = response['user']
            print(f"   Token obtained: {self.token[:20]}...")
            print(f"   User ID: {self.user_data['id']}")
            return True
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        if not self.user_data:
            self.log_test("User Login", False, "No user data available for login test")
            return False
            
        login_data = {
            "email": self.user_data['email'],
            "password": "TestPass123!"  # We know this from signup
        }
        
        success, response = self.run_test(
            "User Login",
            "POST", 
            "auth/login",
            200,
            data=login_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   New token obtained: {self.token[:20]}...")
            return True
        return False

    def test_get_user_profile(self):
        """Test getting current user profile"""
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_get_products(self):
        """Test getting user's products (should have 2 auto-created)"""
        success, response = self.run_test(
            "Get Products",
            "GET",
            "products",
            200
        )
        
        if success:
            self.products = response
            expected_products = 2
            actual_count = len(self.products)
            
            if actual_count == expected_products:
                print(f"   ✅ Found {actual_count} products as expected")
                for product in self.products:
                    print(f"   - {product['name']}: ${product['price']}, {product['units_sold']} units")
                return True
            else:
                self.log_test("Product Count Validation", False, 
                            f"Expected {expected_products} products, got {actual_count}")
                return False
        return False

    def test_update_product(self):
        """Test updating a product"""
        if not self.products:
            self.log_test("Update Product", False, "No products available to update")
            return False
            
        product = self.products[0]
        update_data = {
            "name": f"Updated {product['name']}",
            "price": product['price'] + 100,
            "units_sold": product['units_sold'] + 10,
            "growth_rate": 0.20
        }
        
        success, response = self.run_test(
            "Update Product",
            "PUT",
            f"products/{product['id']}",
            200,
            data=update_data
        )
        
        if success:
            # Verify the update
            if response.get('name') == update_data['name']:
                print(f"   ✅ Product name updated to: {response['name']}")
                return True
            else:
                self.log_test("Product Update Verification", False, "Updated data not reflected")
                return False
        return False

    def test_sales_forecast(self):
        """Test sales forecasting calculation"""
        if not self.products:
            self.log_test("Sales Forecast", False, "No products available for forecast")
            return False
            
        product = self.products[0]
        
        success, response = self.run_test(
            "Sales Forecast Calculation",
            "POST",
            f"forecast?product_id={product['id']}",
            200
        )
        
        if success:
            # Just verify that we get a valid forecast response
            actual_forecast = response.get('forecast_units', 0)
            current_units = response.get('current_units', 0)
            growth_rate = response.get('growth_rate', 0)
            
            if actual_forecast > 0 and current_units > 0:
                print(f"   ✅ Forecast calculation working: {current_units} → {actual_forecast} units (growth: {growth_rate*100}%)")
                return True
            else:
                self.log_test("Forecast Calculation Verification", False, 
                            f"Invalid forecast data: {response}")
                return False
        return False

    def test_get_alerts(self):
        """Test getting user alerts"""
        success, response = self.run_test(
            "Get Alerts",
            "GET",
            "alerts",
            200
        )
        
        if success:
            print(f"   ✅ Found {len(response)} alerts")
            return True
        return False

    def test_ai_chatbot(self):
        """Test AI chatbot integration"""
        chat_message = {
            "message": "What is sales forecasting?"
        }
        
        success, response = self.run_test(
            "AI Chatbot (ShubhLabh)",
            "POST",
            "chat",
            200,
            data=chat_message
        )
        
        if success and 'response' in response:
            ai_response = response['response']
            print(f"   ✅ AI Response: {ai_response[:100]}...")
            return True
        return False

    def test_export_csv(self):
        """Test CSV export"""
        print(f"\n🔍 Testing CSV Export...")
        url = f"{self.api_url}/export/csv"
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            response = requests.get(url, headers=headers, timeout=30)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                if 'csv' in content_type or 'text' in content_type:
                    print(f"   ✅ CSV export successful, size: {len(response.content)} bytes")
                    self.log_test("CSV Export", True)
                    return True
                else:
                    self.log_test("CSV Export", False, f"Wrong content type: {content_type}")
                    return False
            else:
                self.log_test("CSV Export", False, f"Status code: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("CSV Export", False, f"Request failed: {str(e)}")
            return False

    def test_export_pdf(self):
        """Test PDF export"""
        print(f"\n🔍 Testing PDF Export...")
        url = f"{self.api_url}/export/pdf"
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            response = requests.get(url, headers=headers, timeout=30)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                if 'pdf' in content_type:
                    print(f"   ✅ PDF export successful, size: {len(response.content)} bytes")
                    self.log_test("PDF Export", True)
                    return True
                else:
                    self.log_test("PDF Export", False, f"Wrong content type: {content_type}")
                    return False
            else:
                self.log_test("PDF Export", False, f"Status code: {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("PDF Export", False, f"Request failed: {str(e)}")
            return False

    def test_csv_upload(self):
        """Test CSV upload functionality"""
        print(f"\n🔍 Testing CSV Upload...")
        url = f"{self.api_url}/products/upload-csv"
        headers = {'Authorization': f'Bearer {self.token}'}
        
        # Get initial product count
        initial_success, initial_response = self.run_test(
            "Get Products Before Upload",
            "GET",
            "products",
            200
        )
        
        if not initial_success:
            self.log_test("CSV Upload - Initial Product Count", False, "Could not get initial product count")
            return False
            
        initial_count = len(initial_response)
        print(f"   Initial product count: {initial_count}")
        
        try:
            # Read the test CSV file
            csv_file_path = '/tmp/test_products.csv'
            with open(csv_file_path, 'rb') as f:
                files = {'file': ('test_products.csv', f, 'text/csv')}
                response = requests.post(url, headers=headers, files=files, timeout=30)
            
            if response.status_code == 200:
                response_data = response.json()
                products_created = response_data.get('products_created', 0)
                message = response_data.get('message', '')
                
                print(f"   ✅ CSV upload successful: {message}")
                print(f"   Products created: {products_created}")
                
                # Verify products were actually created
                final_success, final_response = self.run_test(
                    "Get Products After Upload",
                    "GET", 
                    "products",
                    200
                )
                
                if final_success:
                    final_count = len(final_response)
                    expected_count = initial_count + products_created
                    
                    if final_count == expected_count:
                        print(f"   ✅ Product count verification: {initial_count} → {final_count}")
                        
                        # Check if uploaded products have correct data
                        uploaded_products = [p for p in final_response if p['name'] in ['Laptop Pro', 'Wireless Mouse', 'Gaming Keyboard', '4K Monitor', 'USB-C Hub']]
                        
                        if len(uploaded_products) == products_created:
                            print(f"   ✅ All uploaded products found in database")
                            for product in uploaded_products:
                                print(f"   - {product['name']}: ${product['price']}, {product['units_sold']} units, {product['growth_rate']*100}% growth")
                            
                            self.log_test("CSV Upload", True)
                            return True
                        else:
                            self.log_test("CSV Upload - Product Verification", False, 
                                        f"Expected {products_created} uploaded products, found {len(uploaded_products)}")
                            return False
                    else:
                        self.log_test("CSV Upload - Count Verification", False, 
                                    f"Expected {expected_count} total products, got {final_count}")
                        return False
                else:
                    self.log_test("CSV Upload - Final Count Check", False, "Could not verify final product count")
                    return False
                    
            else:
                error_msg = f"Status code: {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text[:200]}"
                
                self.log_test("CSV Upload", False, error_msg)
                return False
                
        except Exception as e:
            self.log_test("CSV Upload", False, f"Request failed: {str(e)}")
            return False

    def test_csv_upload_invalid_file(self):
        """Test CSV upload with invalid file"""
        print(f"\n🔍 Testing CSV Upload with Invalid File...")
        url = f"{self.api_url}/products/upload-csv"
        headers = {'Authorization': f'Bearer {self.token}'}
        
        try:
            # Create invalid CSV content (missing required headers)
            invalid_csv = "invalid,headers\ntest,data"
            
            files = {'file': ('invalid.csv', invalid_csv, 'text/csv')}
            response = requests.post(url, headers=headers, files=files, timeout=30)
            
            # Should return 400 for invalid CSV
            if response.status_code == 400:
                print(f"   ✅ Invalid CSV properly rejected with status 400")
                self.log_test("CSV Upload - Invalid File Handling", True)
                return True
            else:
                self.log_test("CSV Upload - Invalid File Handling", False, 
                            f"Expected 400, got {response.status_code}")
                return False
                
        except Exception as e:
            self.log_test("CSV Upload - Invalid File Handling", False, f"Request failed: {str(e)}")
            return False

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting BalanceShEEt Backend API Tests")
        print(f"Base URL: {self.base_url}")
        print("=" * 60)
        
        # Authentication Tests
        if not self.test_user_signup():
            print("❌ Signup failed, stopping tests")
            return False
            
        if not self.test_user_login():
            print("❌ Login failed, stopping tests") 
            return False
            
        self.test_get_user_profile()
        
        # Product Tests
        if not self.test_get_products():
            print("❌ Product retrieval failed, stopping tests")
            return False
            
        self.test_update_product()
        self.test_sales_forecast()
        
        # Feature Tests
        self.test_get_alerts()
        self.test_ai_chatbot()
        self.test_export_csv()
        self.test_export_pdf()
        
        # CSV Upload Tests
        self.test_csv_upload()
        self.test_csv_upload_invalid_file()
        
        # Print Results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests passed!")
            return True
        else:
            print("⚠️  Some backend tests failed")
            failed_tests = [r for r in self.test_results if not r['success']]
            print("\nFailed Tests:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['details']}")
            return False

def main():
    tester = BalanceSheetAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())