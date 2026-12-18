import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthUser, CustomerUser } from '../types';
import { api } from '../api/client';

interface CustomerRegisterPayload {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  customer: CustomerUser | null;
  customerToken: string | null;
  isCustomerAuthenticated: boolean;
  customerLogin: (email: string, password: string) => Promise<void>;
  customerRegister: (payload: CustomerRegisterPayload) => Promise<void>;
  customerLogout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerUser | null>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('smartq_token');
    const savedUser = localStorage.getItem('smartq_user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('smartq_token');
        localStorage.removeItem('smartq_user');
      }
    }

    const savedCustomerToken = localStorage.getItem('smartq_customer_token');
    const savedCustomer = localStorage.getItem('smartq_customer_user');

    if (savedCustomerToken && savedCustomer) {
      try {
        setCustomerToken(savedCustomerToken);
        setCustomer(JSON.parse(savedCustomer));
      } catch {
        localStorage.removeItem('smartq_customer_token');
        localStorage.removeItem('smartq_customer_user');
      }
    }

    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.post<{
      access_token: string;
      token_type: string;
      role: 'SUPER_ADMIN' | 'HOSPITAL_ADMIN' | 'QUEUE_STAFF';
      email: string;
      full_name: string;
    }>('/auth/admin/login', { email, password });

    const authUser: AuthUser = {
      email: data.email,
      full_name: data.full_name,
      role: data.role,
      token: data.access_token
    };

    localStorage.setItem('smartq_token', data.access_token);
    localStorage.setItem('smartq_user', JSON.stringify(authUser));

    setToken(data.access_token);
    setUser(authUser);
  };

  const logout = () => {
    localStorage.removeItem('smartq_token');
    localStorage.removeItem('smartq_user');
    setToken(null);
    setUser(null);
    window.location.href = '/admin/login';
  };

  const saveCustomerSession = (data: {
    access_token: string;
    id: number;
    email: string;
    full_name: string;
    phone?: string | null;
  }) => {
    const customerUser: CustomerUser = {
      id: data.id,
      email: data.email,
      full_name: data.full_name,
      phone: data.phone ?? null,
      role: 'CUSTOMER',
      token: data.access_token
    };

    localStorage.setItem('smartq_customer_token', data.access_token);
    localStorage.setItem('smartq_customer_user', JSON.stringify(customerUser));
    setCustomerToken(data.access_token);
    setCustomer(customerUser);
  };

  const customerLogin = async (email: string, password: string) => {
    const data = await api.post<{
      access_token: string;
      id: number;
      email: string;
      full_name: string;
      phone?: string | null;
    }>('/auth/customer/login', { email, password });
    saveCustomerSession(data);
  };

  const customerRegister = async (payload: CustomerRegisterPayload) => {
    const data = await api.post<{
      access_token: string;
      id: number;
      email: string;
      full_name: string;
      phone?: string | null;
    }>('/auth/customer/register', payload);
    saveCustomerSession(data);
  };

  const customerLogout = () => {
    localStorage.removeItem('smartq_customer_token');
    localStorage.removeItem('smartq_customer_user');
    setCustomerToken(null);
    setCustomer(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token,
        login,
        logout,
        customer,
        customerToken,
        isCustomerAuthenticated: !!customerToken,
        customerLogin,
        customerRegister,
        customerLogout,
        loading
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
