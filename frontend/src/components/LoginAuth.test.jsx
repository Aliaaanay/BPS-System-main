/**
 * LoginAuth.test.jsx - White Box Testing untuk LoginAuth Component
 * 
 * Testing scenarios:
 * 1. Input validation
 * 2. Toggle antara email dan phone
 * 3. Formatting identifier
 * 4. Payload creation
 * 5. Form submission
 * 6. Error handling
 * 7. State management
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginAuth from './LoginAuth';
import api from '../api';

// Mock api module
jest.mock('../api');

describe('LoginAuth - White Box Testing', () => {
  
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  describe('Component Rendering', () => {
    test('should render login form correctly', () => {
      render(<LoginAuth />);
      
      expect(screen.getByRole('heading', { name: /BPS Login/i })).toBeInTheDocument();
      expect(screen.getByTestId('identifier-input')).toBeInTheDocument();
      expect(screen.getByTestId('password-input')).toBeInTheDocument();
      expect(screen.getByTestId('submit-button')).toBeInTheDocument();
    });

    test('should show email input initially', () => {
      render(<LoginAuth />);
      
      const identifierInput = screen.getByTestId('identifier-input');
      expect(identifierInput).toHaveAttribute('type', 'email');
      expect(identifierInput).toHaveAttribute('placeholder', 'nama@example.com');
    });
  });

  describe('Input Validation', () => {
    test('should show error when identifier is empty', async () => {
      render(<LoginAuth />);
      
      const submitBtn = screen.getByTestId('submit-button');
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByTestId('identifier-error')).toBeInTheDocument();
        expect(screen.getByTestId('identifier-error')).toHaveTextContent('Email atau nomor telepon wajib diisi');
      });
    });

    test('should show error when password is empty', async () => {
      render(<LoginAuth />);
      
      const identifierInput = screen.getByTestId('identifier-input');
      await userEvent.type(identifierInput, 'test@example.com');

      const submitBtn = screen.getByTestId('submit-button');
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByTestId('password-error')).toBeInTheDocument();
        expect(screen.getByTestId('password-error')).toHaveTextContent('Password wajib diisi');
      });
    });

    test('should show error when identifier is less than 3 characters', async () => {
      render(<LoginAuth />);
      
      const identifierInput = screen.getByTestId('identifier-input');
      await userEvent.type(identifierInput, 'ab');

      const passwordInput = screen.getByTestId('password-input');
      await userEvent.type(passwordInput, 'password123');

      const submitBtn = screen.getByTestId('submit-button');
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByTestId('identifier-error')).toHaveTextContent('Minimal 3 karakter');
      });
    });

    test('should show error when password is less than 6 characters', async () => {
      render(<LoginAuth />);
      
      const identifierInput = screen.getByTestId('identifier-input');
      await userEvent.type(identifierInput, 'test@example.com');

      const passwordInput = screen.getByTestId('password-input');
      await userEvent.type(passwordInput, '12345');

      const submitBtn = screen.getByTestId('submit-button');
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByTestId('password-error')).toHaveTextContent('Password minimal 6 karakter');
      });
    });
  });

  describe('Toggle Input Type', () => {
    test('should toggle from email to phone', async () => {
      render(<LoginAuth />);
      
      let identifierInput = screen.getByTestId('identifier-input');
      expect(identifierInput).toHaveAttribute('type', 'email');

      const toggleBtn = screen.getByTestId('toggle-input-type');
      fireEvent.click(toggleBtn);

      identifierInput = screen.getByTestId('identifier-input');
      expect(identifierInput).toHaveAttribute('type', 'tel');
      expect(identifierInput).toHaveAttribute('placeholder', '08XXXXXXXXXX');
    });

    test('should clear identifier when toggling', async () => {
      render(<LoginAuth />);
      
      const identifierInput = screen.getByTestId('identifier-input');
      await userEvent.type(identifierInput, 'test@example.com');

      expect(identifierInput).toHaveValue('test@example.com');

      const toggleBtn = screen.getByTestId('toggle-input-type');
      fireEvent.click(toggleBtn);

      await waitFor(() => {
        expect(identifierInput).toHaveValue('');
      });
    });
  });

  describe('Form Submission - Valid Input', () => {
    test('should submit form with valid email and password', async () => {
      const mockLoginSuccess = jest.fn();
      api.post.mockResolvedValue({
        data: {
          token: 'test-token-123',
          user: { id: 1, email: 'test@example.com' }
        }
      });

      render(<LoginAuth onLoginSuccess={mockLoginSuccess} />);

      const identifierInput = screen.getByTestId('identifier-input');
      const passwordInput = screen.getByTestId('password-input');
      const submitBtn = screen.getByTestId('submit-button');

      await userEvent.type(identifierInput, 'test@example.com');
      await userEvent.type(passwordInput, 'password123');
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/auth/login', {
          email: 'test@example.com',
          password: 'password123'
        });
      });
    });

    test('should save token to localStorage on successful login', async () => {
      api.post.mockResolvedValue({
        data: {
          token: 'test-token-123',
          user: { id: 1, email: 'test@example.com' }
        }
      });

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(localStorage.getItem('token')).toBe('test-token-123');
      });
    });

    test('should show success message on successful login', async () => {
      api.post.mockResolvedValue({
        data: {
          token: 'test-token-123',
          user: { id: 1, email: 'test@example.com' }
        }
      });

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(screen.getByTestId('success-message')).toBeInTheDocument();
        expect(screen.getByTestId('success-message')).toHaveTextContent('Login berhasil!');
      });
    });

    test('should call onLoginSuccess callback when provided', async () => {
      const mockCallback = jest.fn();
      api.post.mockResolvedValue({
        data: {
          token: 'test-token-123',
          user: { id: 1, email: 'test@example.com' }
        }
      });

      render(<LoginAuth onLoginSuccess={mockCallback} />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(mockCallback).toHaveBeenCalled();
      });
    });
  });

  describe('Form Submission - Invalid Response', () => {
    test('should show error message on API failure', async () => {
      api.post.mockRejectedValue({
        response: {
          status: 401,
          data: { message: 'Kredensial tidak valid' }
        }
      });

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'wrongpassword');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument();
        expect(screen.getByTestId('error-message')).toHaveTextContent('Kredensial tidak valid');
      });
    });

    test('should show generic error on unknown API error', async () => {
      api.post.mockRejectedValue(new Error('Network error'));

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument();
        expect(screen.getByTestId('error-message')).toHaveTextContent('Terjadi kesalahan tidak terduga');
      });
    });
  });

  describe('Clear and Reset Functions', () => {
    test('should clear error message when close button is clicked', async () => {
      api.post.mockRejectedValue({
        response: {
          data: { message: 'Error' }
        }
      });

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('close-error'));

      await waitFor(() => {
        expect(screen.queryByTestId('error-message')).not.toBeInTheDocument();
      });
    });

    test('should reset form when reset button is clicked', async () => {
      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');

      expect(screen.getByTestId('identifier-input')).toHaveValue('test@example.com');
      expect(screen.getByTestId('password-input')).toHaveValue('password123');

      fireEvent.click(screen.getByTestId('reset-button'));

      await waitFor(() => {
        expect(screen.getByTestId('identifier-input')).toHaveValue('');
        expect(screen.getByTestId('password-input')).toHaveValue('');
      });
    });
  });

  describe('Phone Number Formatting', () => {
    test('should format phone number correctly when using phone input', async () => {
      api.post.mockResolvedValue({
        data: {
          token: 'test-token-123',
          user: { id: 1, phone: '62812345678' }
        }
      });

      render(<LoginAuth />);

      const toggleBtn = screen.getByTestId('toggle-input-type');
      fireEvent.click(toggleBtn);

      await userEvent.type(screen.getByTestId('identifier-input'), '0812345678');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/auth/login', {
          phone: '62812345678',
          password: 'password123'
        });
      });
    });
  });

  describe('Loading State', () => {
    test('should disable submit button while loading', async () => {
      api.post.mockImplementation(() => new Promise(() => {})); // Never resolves

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(screen.getByTestId('submit-button')).toBeDisabled();
        expect(screen.getByTestId('submit-button')).toHaveTextContent('Logging in...');
      });
    });

    test('should disable inputs while loading', async () => {
      api.post.mockImplementation(() => new Promise(() => {})); // Never resolves

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'test@example.com');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(screen.getByTestId('identifier-input')).toBeDisabled();
        expect(screen.getByTestId('password-input')).toBeDisabled();
      });
    });
  });

  describe('Edge Cases', () => {
    test('should handle email with spaces', async () => {
      api.post.mockResolvedValue({
        data: { token: 'test-token-123' }
      });

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), '  test@example.com  ');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/auth/login', {
          email: 'test@example.com',
          password: 'password123'
        });
      });
    });

    test('should handle case insensitive email', async () => {
      api.post.mockResolvedValue({
        data: { token: 'test-token-123' }
      });

      render(<LoginAuth />);

      await userEvent.type(screen.getByTestId('identifier-input'), 'TEST@EXAMPLE.COM');
      await userEvent.type(screen.getByTestId('password-input'), 'password123');
      fireEvent.click(screen.getByTestId('submit-button'));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledWith('/auth/login', {
          email: 'test@example.com',
          password: 'password123'
        });
      });
    });
  });
});
