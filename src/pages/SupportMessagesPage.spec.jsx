import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SupportMessagesPage from './SupportMessagesPage';
import { adminService } from '../api/adminService';

describe('SupportMessagesPage (Admin)', () => {
  it('ouvre la modale Annonce groupée et diffuse un message', async () => {
    vi.spyOn(adminService, 'getSupportThreads').mockResolvedValue([]);
    const broadcastSpy = vi
      .spyOn(adminService, 'broadcastSupportMessage')
      .mockResolvedValueOnce({ sentCount: 4 });

    render(<SupportMessagesPage />);

    const openBtn = screen.getByRole('button', { name: /Annonce groupée/i });
    fireEvent.click(openBtn);

    const textarea = screen.getByPlaceholderText(/Nouvelle mise à jour Vendix/i);
    fireEvent.change(textarea, { target: { value: 'Maintenance à 23h' } });

    const submitBtn = screen.getByRole('button', { name: /Diffuser à tous/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(broadcastSpy).toHaveBeenCalledWith('Maintenance à 23h');
      expect(
        screen.getByText(/Annonce envoyée à 4 boutique\(s\)/i),
      ).toBeInTheDocument();
    });
  });
});
