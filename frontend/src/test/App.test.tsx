import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { WebSocketProvider } from '@/context/WebSocketContext';
import { CustomerBottomNav } from '@/components/layout/CustomerBottomNav';
import { HomePage } from '@/pages/HomePage';
import { RegisterPage } from '@/pages/RegisterPage';
import { SubmitComplaintPage } from '@/pages/customer/SubmitComplaintPage';
import { CustomerComplaintDetailPage } from '@/pages/customer/CustomerComplaintDetailPage';
import { CustomerProfilePage } from '@/pages/customer/CustomerProfilePage';
import { api } from '@/lib/api';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ id: 'cmp-1' }),
  };
});

vi.mock('@/lib/api', () => ({
  API_BASE_URL: '',
  setAccessToken: vi.fn(),
  getAccessToken: vi.fn(() => null),
  registerSessionLostHandler: vi.fn(),
  extractErrorMessage: vi.fn((err: unknown) => (err instanceof Error ? err.message : 'Error')),
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('axios', () => ({
  default: {
    post: vi.fn(() => Promise.reject(new Error('No session'))),
    create: vi.fn(),
    isAxiosError: vi.fn(() => false),
  },
}));

describe('MR. PERFECT CARE Mobile-First Frontend', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.scrollTo = vi.fn();
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/api/public/settings') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              company_name: 'Mr. Perfect Solutions',
              platform_name: 'MR. PERFECT CARE',
              chennai_office_phone: '+91 7200208420',
              hyderabad_office_phone: '+91 8500053232',
              support_email: 'mrperfectsolutions@gmail.com',
            },
          },
        });
      }
      if (url === '/api/products') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'p1',
                categoryId: 'c1',
                categoryName: 'IP Cameras',
                name: 'CP Plus 32 Channel NVR',
                itemType: 'PRODUCT',
                requiresSerialNumber: true,
                active: true,
                createdAt: '',
                updatedAt: '',
              },
            ],
          },
        });
      }
      if (url === '/api/product-categories') {
        return Promise.resolve({
          data: {
            success: true,
            data: [{ id: 'c1', name: 'IP Cameras', slug: 'ip-cameras', displayOrder: 1, active: true }],
          },
        });
      }
      if (url === '/api/customer/profile') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              customerId: 'cust-1',
              userId: 'u-1',
              fullName: 'Karthik Rajan',
              email: 'karthik@example.com',
              mobileNumber: '9876543210',
              address: '12 Velachery Rd',
              city: 'Chennai',
              state: 'Tamil Nadu',
              pinCode: '600100',
              createdAt: '2026-12-01T10:00:00Z',
            },
          },
        });
      }
      if (url === '/api/customer/warranties') {
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                id: 'w1',
                customerId: 'cust-1',
                customerName: 'Karthik Rajan',
                customerMobile: '9876543210',
                productId: 'p1',
                productName: 'CP Plus 32 Channel NVR',
                productModel: 'CP-UVR-3200',
                invoiceNumber: 'MPS-INV-101',
                serialNumber: 'SN-12345',
                purchaseDate: '2026-01-15',
                warrantyStartDate: '2026-01-15',
                warrantyEndDate: '2027-01-15',
                warrantyMonths: 12,
                warrantyStatus: 'ACTIVE',
                daysRemaining: 43,
                createdAt: '2026-01-15T10:00:00Z',
              },
            ],
          },
        });
      }
      if (url === '/api/customer/complaints/cmp-1') {
        return Promise.resolve({
          data: {
            success: true,
            data: {
              id: 'cmp-1',
              ticketId: 'MPS-2026-00001',
              customerId: 'cust-1',
              contactName: 'Karthik Rajan',
              contactMobile: '9876543210',
              contactEmail: 'karthik@example.com',
              serviceLocation: 'Medavakkam, Chennai',
              installationAddress: '12 Velachery Rd, Chennai',
              productName: 'CP Plus 32 Channel NVR',
              productCategory: 'IP Cameras',
              productModel: 'CP-UVR-3200',
              serialNumber: 'SN-12345',
              invoiceNumber: 'MPS-INV-101',
              complaintCategory: 'Camera Not Working',
              title: 'NVR Channel 4 offline',
              description: 'Channel 4 video lost since morning.',
              priority: 'HIGH',
              preferredContactMethod: 'PHONE',
              status: 'ASSIGNED',
              assignedTechnician: {
                technicianId: 't1',
                employeeCode: 'TECH-01',
                fullName: 'Arjun S',
                mobileNumber: '9940011223',
                specialization: 'IP Cameras & NVR',
              },
              createdAt: '2026-12-03T09:00:00Z',
              updatedAt: '2026-12-03T10:00:00Z',
              attachments: [],
              statusHistory: [
                {
                  id: 'h1',
                  previousStatus: null,
                  newStatus: 'NEW',
                  changedByName: 'Karthik Rajan',
                  changedByRole: 'CUSTOMER',
                  remarks: 'Submitted',
                  createdAt: '2026-12-03T09:00:00Z',
                },
              ],
              messages: [
                {
                  id: 'm1',
                  senderName: 'Admin Support',
                  senderRole: 'ADMIN',
                  messageText: 'Technician assigned for today.',
                  attachments: [],
                  createdAt: '2026-12-03T09:30:00Z',
                },
                {
                  id: 'm2',
                  senderName: 'Karthik Rajan',
                  senderRole: 'CUSTOMER',
                  messageText: 'Thank you, available after 2 PM.',
                  attachments: [],
                  createdAt: '2026-12-03T09:35:00Z',
                },
              ],
              internalNotes: [],
              appointments: [],
            },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });
  });

  it('renders official branding, CTAs, dynamic products, and regional contact details on HomePage', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getAllByText(/Submit a Complaint/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Track My Complaint/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Request Installation/i)).toBeInTheDocument();
    expect(screen.getByText(/Request Maintenance/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText('CP Plus 32 Channel NVR')).toBeInTheDocument();
    });
    expect(screen.getAllByText(/\+91 7200208420/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\+91 8500053232/).length).toBeGreaterThan(0);
  });

  it('renders all 9 required fields on Customer Registration form', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <RegisterPage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/^Full Name \*/i)).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/^Mobile Number \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email Address \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Confirm Password \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Address \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^City \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^State \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^PIN Code \*/i)).toBeInTheDocument();
  });

  it('renders all 5 fixed bottom navigation tabs (HOME, TICKETS, CREATE, TRACK, PROFILE)', () => {
    render(
      <MemoryRouter initialEntries={['/customer/dashboard']}>
        <CustomerBottomNav />
      </MemoryRouter>
    );

    expect(screen.getByText('HOME')).toBeInTheDocument();
    expect(screen.getByText('TICKETS')).toBeInTheDocument();
    expect(screen.getByText('CREATE')).toBeInTheDocument();
    expect(screen.getByText('TRACK')).toBeInTheDocument();
    expect(screen.getByText('PROFILE')).toBeInTheDocument();
  });

  it('renders 4-step Submit Complaint wizard starting with Product Details', async () => {
    render(
      <MemoryRouter initialEntries={['/customer/complaints/new']}>
        <SubmitComplaintPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Step 1 of 4/i)).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/^Product Category \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Product Name \*/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Model Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Serial Number/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Purchase Date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Invoice Number/i)).toBeInTheDocument();
  });

  it('renders all 6 stacked sections and chat-style messages on CustomerComplaintDetailPage', async () => {
    render(
      <MemoryRouter initialEntries={['/customer/complaints/cmp-1']}>
        <AuthProvider>
          <WebSocketProvider>
            <CustomerComplaintDetailPage />
          </WebSocketProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('MPS-2026-00001')).toBeInTheDocument();
    });
    expect(screen.getByText('Complaint Information')).toBeInTheDocument();
    expect(screen.getByText('Complaint Progress')).toBeInTheDocument();
    expect(screen.getByText('Assigned Technician')).toBeInTheDocument();
    expect(screen.getByText('Service Appointment')).toBeInTheDocument();
    expect(screen.getByText(/Uploaded Attachments/i)).toBeInTheDocument();
    expect(screen.getByText('Customer Support Messages')).toBeInTheDocument();
    expect(screen.getByText('Technician assigned for today.')).toBeInTheDocument();
    expect(screen.getByText('Thank you, available after 2 PM.')).toBeInTheDocument();
  });

  it('renders mobile-friendly Profile and Warranty cards on CustomerProfilePage', async () => {
    render(
      <MemoryRouter initialEntries={['/customer/profile']}>
        <AuthProvider>
          <CustomerProfilePage />
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Karthik Rajan')).toBeInTheDocument();
    });
    expect(screen.getByText('9876543210')).toBeInTheDocument();
    expect(screen.getByText('CP Plus 32 Channel NVR')).toBeInTheDocument();
    expect(screen.getByText('SN-12345')).toBeInTheDocument();
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();
  });
});
