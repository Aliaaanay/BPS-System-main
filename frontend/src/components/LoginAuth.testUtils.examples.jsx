/**
 * Example Usage of LoginAuth Testing Utilities
 * 
 * Demonstrasi cara menggunakan test utilities untuk simplify testing
 * Uncomment dan modify sesuai kebutuhan
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginAuth from './LoginAuth';
import {
  renderWithRouter,
  mockSuccessLogin,
  mockInvalidCredentials,
  mockUserNotFound,
  mockNetworkError,
  testData,
  setupDefaultMocks,
  getFormElements,
  fillForm,
  submitForm,
  verifyAPICall,
  waitForAndVerifyError,
  waitForSuccessMessage,
  verifyTokenSaved,
  verifyTokenCleared,
  verifyFormDisabled,
  verifyFormEnabled,
  verifyFormCleared,
  verifyInputType,
  smokeTest
} from './LoginAuth.testUtils';
import api from '../api';

// Mock api module
jest.mock('../api');

describe('LoginAuth - Using Test Utilities', () => {
  
  beforeEach(setupDefaultMocks);

  // ============================================
  // EXAMPLE 1: Simple Smoke Test
  // ============================================
  describe('Example 1: Smoke Tests', () => {
    test('should render without crashing', () => {
      smokeTest(<LoginAuth />);
    });

    test('should render all required elements', () => {
      renderWithRouter(<LoginAuth />);
      
      const { 
        identifierInput, 
        passwordInput, 
        submitButton 
      } = getFormElements(screen);
      
      expect(identifierInput).toBeInTheDocument();
      expect(passwordInput).toBeInTheDocument();
      expect(submitButton).toBeInTheDocument();
    });
  });

  // ============================================
  // EXAMPLE 2: Using Test Data
  // ============================================
  describe('Example 2: Using Test Data', () => {
    test('login with valid email from testData', async () => {
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        verifyAPICall({
          email: testData.validEmail,
          password: testData.validPassword
        });
      });
    });

    test('login with valid phone from testData', async () => {
      renderWithRouter(<LoginAuth />);
      
      const { toggleButton } = getFormElements(screen);
      fireEvent.click(toggleButton);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validPhone, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        verifyAPICall({
          phone: testData.formattedPhone,
          password: testData.validPassword
        });
      });
    });
  });

  // ============================================
  // EXAMPLE 3: Using Mock Helpers
  // ============================================
  describe('Example 3: Using Mock Helpers', () => {
    test('successful login with mock helper', async () => {
      mockSuccessLogin();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        waitForSuccessMessage(screen);
        verifyTokenSaved();
      });
    });

    test('invalid credentials with mock helper', async () => {
      mockInvalidCredentials();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        'wrongpassword'
      );
      
      submitForm(screen);
      
      await waitForAndVerifyError(screen, 'Kredensial tidak valid');
    });

    test('user not found with mock helper', async () => {
      mockUserNotFound();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        'nonexistent@example.com', 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitForAndVerifyError(screen, 'Pengguna tidak ditemukan');
    });

    test('network error with mock helper', async () => {
      mockNetworkError();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitForAndVerifyError(screen, 'Terjadi kesalahan tidak terduga');
    });
  });

  // ============================================
  // EXAMPLE 4: Verify Form States
  // ============================================
  describe('Example 4: Verify Form States', () => {
    test('form should be disabled during loading', async () => {
      api.post.mockImplementation(() => new Promise(() => {}));
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        verifyFormDisabled(screen);
      });
    });

    test('form should be enabled after completion', async () => {
      mockSuccessLogin();
      renderWithRouter(<LoginAuth />);
      
      verifyFormEnabled(screen);
    });

    test('form should be cleared after reset', async () => {
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        testData.validPassword
      );
      
      const { resetButton } = getFormElements(screen);
      fireEvent.click(resetButton);
      
      await waitFor(() => {
        verifyFormCleared(screen);
      });
    });
  });

  // ============================================
  // EXAMPLE 5: Verify Input Type Changes
  // ============================================
  describe('Example 5: Verify Input Type', () => {
    test('default input type should be email', () => {
      renderWithRouter(<LoginAuth />);
      verifyInputType(screen, 'email');
    });

    test('input type should change to tel after toggle', () => {
      renderWithRouter(<LoginAuth />);
      
      const { toggleButton } = getFormElements(screen);
      fireEvent.click(toggleButton);
      
      verifyInputType(screen, 'tel');
    });
  });

  // ============================================
  // EXAMPLE 6: Edge Cases with testData
  // ============================================
  describe('Example 6: Edge Cases', () => {
    test('should handle email with leading/trailing spaces', async () => {
      mockSuccessLogin();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.edgeCases.emailWithSpaces, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        verifyAPICall({
          email: testData.validEmail, // Should be trimmed
          password: testData.validPassword
        });
      });
    });

    test('should normalize email to lowercase', async () => {
      mockSuccessLogin();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.edgeCases.emailUppercase, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        verifyAPICall({
          email: testData.validEmail, // Should be lowercase
          password: testData.validPassword
        });
      });
    });

    test('should format phone number with +62 prefix', async () => {
      mockSuccessLogin();
      renderWithRouter(<LoginAuth />);
      
      const { toggleButton } = getFormElements(screen);
      fireEvent.click(toggleButton);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.edgeCases.phoneWithZero, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        verifyAPICall({
          phone: testData.edgeCases.phoneAlready62,
          password: testData.validPassword
        });
      });
    });
  });

  // ============================================
  // EXAMPLE 7: Verify Token Storage
  // ============================================
  describe('Example 7: Token Storage', () => {
    test('should save token to localStorage on success', async () => {
      mockSuccessLogin();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        testData.validPassword
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        const token = verifyTokenSaved();
        expect(token).toBeTruthy();
        expect(token).toContain('eyJhbGc');
      });
    });

    test('should not save token on failure', async () => {
      mockInvalidCredentials();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        'wrongpassword'
      );
      
      submitForm(screen);
      
      await waitFor(() => {
        verifyTokenCleared();
      });
    });
  });

  // ============================================
  // EXAMPLE 8: Complete User Flow
  // ============================================
  describe('Example 8: Complete User Flows', () => {
    test('complete successful login flow', async () => {
      mockSuccessLogin();
      renderWithRouter(<LoginAuth />);
      
      // 1. Verify form is initially enabled
      verifyFormEnabled(screen);
      
      // 2. Fill form
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        testData.validPassword
      );
      
      // 3. Submit form
      submitForm(screen);
      
      // 4. Verify form is disabled while loading
      await waitFor(() => {
        verifyFormDisabled(screen);
      });
      
      // 5. Wait for success
      await waitFor(() => {
        waitForSuccessMessage(screen);
      });
      
      // 6. Verify token saved
      verifyTokenSaved();
    });

    test('complete failed login → retry → success flow', async () => {
      // First attempt: fail
      mockInvalidCredentials();
      renderWithRouter(<LoginAuth />);
      
      await fillForm(
        screen, 
        userEvent, 
        testData.validEmail, 
        'wrongpassword'
      );
      
      submitForm(screen);
      
      await waitForAndVerifyError(screen, 'Kredensial tidak valid');
      
      // Close error
      const { closeError } = getFormElements(screen);
      fireEvent.click(closeError);
      
      // Second attempt: success
      setupDefaultMocks(); // Reset mocks
      mockSuccessLogin();
      
      // Clear old password
      const { passwordInput } = getFormElements(screen);
      await userEvent.clear(passwordInput);
      await userEvent.type(passwordInput, testData.validPassword);
      
      submitForm(screen);
      
      // Verify success
      await waitFor(() => {
        waitForSuccessMessage(screen);
        verifyTokenSaved();
      });
    });
  });
});

/**
 * USAGE PATTERNS SUMMARY
 * 
 * 1. Smoke Test
 *    smokeTest(<LoginAuth />)
 * 
 * 2. Setup Mocks
 *    beforeEach(setupDefaultMocks)
 *    atau
 *    mockSuccessLogin()
 *    mockInvalidCredentials()
 *    mockUserNotFound()
 *    mockNetworkError()
 * 
 * 3. Get Form Elements
 *    const { identifierInput, submitButton } = getFormElements(screen)
 * 
 * 4. Fill & Submit
 *    await fillForm(screen, userEvent, email, password)
 *    submitForm(screen)
 * 
 * 5. Verify Results
 *    verifyAPICall(expectedPayload)
 *    waitForSuccessMessage(screen)
 *    waitForAndVerifyError(screen, 'error text')
 *    verifyTokenSaved()
 *    verifyFormDisabled(screen)
 *    verifyFormCleared(screen)
 *    verifyInputType(screen, 'email')
 * 
 * 6. Use Test Data
 *    testData.validEmail
 *    testData.validPassword
 *    testData.validPhone
 *    testData.edgeCases.*
 */
