import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NewsletterForm from '@/components/home/NewsletterForm';
import { apiFetch } from '@/lib/api/client';
import { toast } from 'sonner';

jest.mock('@/lib/api/client', () => ({
  apiFetch: jest.fn(),
}));

jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('framer-motion', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    motion: {
      div: React.forwardRef(function MotionDiv(
        props: Record<string, any>,
        ref: React.ForwardedRef<HTMLDivElement>,
      ) {
        const { children, initial, whileInView, viewport, transition, ...rest } = props;
        return React.createElement('div', { ...rest, ref }, children);
      }),
    },
  };
});

const mockApiFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;
const mockToast = toast as unknown as { success: jest.Mock; error: jest.Mock };

function response(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as unknown as Response;
}

function submitForm() {
  const input = screen.getByPlaceholderText('Enter your email');
  const form = input.closest('form');
  if (!form) throw new Error('Newsletter form not found');
  fireEvent.submit(form);
  return input as HTMLInputElement;
}

describe('NewsletterForm', () => {
  beforeEach(() => {
    mockApiFetch.mockReset();
    mockToast.success.mockReset();
    mockToast.error.mockReset();
  });

  it('rejects a value without an @ before calling the API', async () => {
    const user = userEvent.setup();
    render(<NewsletterForm />);

    await user.type(screen.getByPlaceholderText('Enter your email'), 'not-an-email');
    submitForm();

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith('Please enter a valid email address');
    });
    expect(mockApiFetch).not.toHaveBeenCalled();
  });

  it('posts the email and homepage source, then clears the field on success', async () => {
    const user = userEvent.setup();
    mockApiFetch.mockResolvedValue(response({ success: true }));
    render(<NewsletterForm />);

    await user.type(screen.getByPlaceholderText('Enter your email'), 'grower@example.com');
    const input = submitForm();

    await waitFor(() => {
      expect(mockApiFetch).toHaveBeenCalledWith('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: 'grower@example.com', source: 'homepage' }),
      });
    });
    await waitFor(() => {
      expect(mockToast.success).toHaveBeenCalledWith(
        'Welcome to Fresh Pick! Check your email for updates.',
      );
    });
    expect(input).toHaveValue('');
    expect(mockToast.error).not.toHaveBeenCalled();
  });

  it('shows the server error message and keeps the email when subscription fails', async () => {
    const user = userEvent.setup();
    mockApiFetch.mockResolvedValue(response({ error: 'This email is already subscribed.' }, false));
    render(<NewsletterForm />);

    const input = screen.getByPlaceholderText('Enter your email');
    await user.type(input, 'grower@example.com');
    submitForm();

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith('This email is already subscribed.');
    });
    expect(input).toHaveValue('grower@example.com');
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it('falls back to a network-failure message when the request throws', async () => {
    const user = userEvent.setup();
    mockApiFetch.mockRejectedValue(new Error('offline'));
    render(<NewsletterForm />);

    await user.type(screen.getByPlaceholderText('Enter your email'), 'grower@example.com');
    submitForm();

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith(
        'Failed to subscribe. Please try again later.',
      );
    });
  });
});
