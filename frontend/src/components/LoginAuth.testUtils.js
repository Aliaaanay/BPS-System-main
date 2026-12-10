/**
 * Test Utilities - LoginAuth Testing Helpers
 * 
 * Helper functions dan utilities untuk simplify testing LoginAuth component
 * Usage: import { renderWithRouter, mockSuccessLogin, etc } from './testUtils'
 */

import React from 'react';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import api from '../api';

/**
 * Render component dengan Router wrapper
 * Berguna karena LoginAuth menggunakan useNavigate dari react-router
 */
export const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

/**
 * Mock successful login response
 */
export const mockSuccessLogin = () => {
  api.post.mockResolvedValue({
    data: {
      message: 'Login berhasil',
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.token',
      user: {
        id: 1,
        email: 'test@example.com',
        role: 'customer',
        profilePhoto: 'https://example.com/photo.jpg'
      }
    }
  });
};

/**
 * Mock invalid credentials response
 */
export const mockInvalidCredentials = () => {
  api.post.mockRejectedValue({
    response: {
      status: 401,
      data: {
        message: 'Kredensial tidak valid'
      }
    }
  });
};

/**
 * Mock user not found response
 */
export const mockUserNotFound = () => {
  api.post.mockRejectedValue({
    response: {
      status: 404,
      data: {
        message: 'Pengguna tidak ditemukan'
      }
    }
  });
};

/**
 * Mock server error response
 */
export const mockServerError = () => {
  api.post.mockRejectedValue({
    response: {
      status: 500,
      data: {
        message: 'Terjadi kesalahan pada server'
      }
    }
  });
};

/**
 * Mock network error (no response)
 */
export const mockNetworkError = () => {
  api.post.mockRejectedValue(
    new Error('Network Error')
  );
};

/**
 * Valid test data
 */
export const testData = {
  validEmail: 'test@example.com',
  validPassword: 'password123',
  validPhone: '0812345678',
  formattedPhone: '62812345678',
  
  invalidEmails: [
    'test',
    'test@',
    '@example.com',
    'test..@example.com'
  ],
  
  invalidPasswords: [
    '12345',      // too short
    '',           // empty
    'pass'        // too short
  ],
  
  edgeCases: {
    emailWithSpaces: '  test@example.com  ',
    emailUppercase: 'TEST@EXAMPLE.COM',
    phoneWithDashes: '0812-345-678',
    phoneWithPlus: '+6281234567',
    phoneWithZero: '0812345678',
    phoneAlready62: '62812345678'
  }
};

/**
 * Setup default mocks untuk setiap test
 * Call dalam beforeEach()
 */
export const setupDefaultMocks = () => {
  // Clear all mocks
  jest.clearAllMocks();
  
  // Clear localStorage
  localStorage.clear();
  
  // Default mock success
  mockSuccessLogin();
};

/**
 * Get form input elements easily
 * Useful untuk test helper functions
 */
export const getFormElements = (screen) => {
  return {
    identifierInput: screen.getByTestId('identifier-input'),
    passwordInput: screen.getByTestId('password-input'),
    submitButton: screen.getByTestId('submit-button'),
    resetButton: screen.getByTestId('reset-button'),
    toggleButton: screen.getByTestId('toggle-input-type'),
    errorMessage: () => screen.queryByTestId('error-message'),
    successMessage: () => screen.queryByTestId('success-message'),
    identifierError: () => screen.queryByTestId('identifier-error'),
    passwordError: () => screen.queryByTestId('password-error')
  };
};

/**
 * Helper untuk fill form dengan data
 */
export const fillForm = async (screen, userEvent, identifier, password) => {
  const elements = getFormElements(screen);
  
  if (identifier) {
    await userEvent.type(elements.identifierInput, identifier);
  }
  
  if (password) {
    await userEvent.type(elements.passwordInput, password);
  }
};

/**
 * Helper untuk submit form
 */
export const submitForm = (screen) => {
  const { submitButton } = getFormElements(screen);
  screen.fireEvent.click(submitButton);
};

/**
 * Verifikasi API call dengan payload tertentu
 */
export const verifyAPICall = (expectedPayload) => {
  expect(api.post).toHaveBeenCalledWith(
    '/auth/login',
    expectedPayload
  );
};

/**
 * Wait for error message dan verify text
 */
export const waitForAndVerifyError = async (screen, expectedMessage) => {
  const { errorMessage } = getFormElements(screen);
  
  await screen.findByTestId('error-message');
  expect(errorMessage()).toHaveTextContent(expectedMessage);
};

/**
 * Wait for success message
 */
export const waitForSuccessMessage = async (screen) => {
  const { successMessage } = getFormElements(screen);
  
  await screen.findByTestId('success-message');
  expect(successMessage()).toBeInTheDocument();
};

/**
 * Verify token in localStorage
 */
export const verifyTokenSaved = (expectedToken = null) => {
  const token = localStorage.getItem('token');
  
  if (expectedToken) {
    expect(token).toBe(expectedToken);
  } else {
    expect(token).toBeTruthy();
  }
  
  return token;
};

/**
 * Verify localStorage cleared
 */
export const verifyTokenCleared = () => {
  expect(localStorage.getItem('token')).toBeNull();
};

/**
 * Verify form is disabled (loading state)
 */
export const verifyFormDisabled = (screen) => {
  const { 
    identifierInput, 
    passwordInput, 
    submitButton 
  } = getFormElements(screen);
  
  expect(identifierInput).toBeDisabled();
  expect(passwordInput).toBeDisabled();
  expect(submitButton).toBeDisabled();
};

/**
 * Verify form is enabled
 */
export const verifyFormEnabled = (screen) => {
  const { 
    identifierInput, 
    passwordInput, 
    submitButton 
  } = getFormElements(screen);
  
  expect(identifierInput).not.toBeDisabled();
  expect(passwordInput).not.toBeDisabled();
  expect(submitButton).not.toBeDisabled();
};

/**
 * Verify form is cleared
 */
export const verifyFormCleared = (screen) => {
  const { identifierInput, passwordInput } = getFormElements(screen);
  
  expect(identifierInput).toHaveValue('');
  expect(passwordInput).toHaveValue('');
};

/**
 * Verify input type
 */
export const verifyInputType = (screen, expectedType) => {
  const { identifierInput } = getFormElements(screen);
  expect(identifierInput).toHaveAttribute('type', expectedType);
};

/**
 * Smoke test - verifikasi component render tanpa crash
 */
export const smokeTest = (component) => {
  const { container } = renderWithRouter(component);
  expect(container).toBeInTheDocument();
};

export default {
  renderWithRouter,
  mockSuccessLogin,
  mockInvalidCredentials,
  mockUserNotFound,
  mockServerError,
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
};
