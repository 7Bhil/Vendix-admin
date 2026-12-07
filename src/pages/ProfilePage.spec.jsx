import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ProfilePage from './ProfilePage';
import { adminService } from '../api/adminService';

describe('ProfilePage (Admin)', () => {
  it('affiche les informations du profil administrateur et la section connexions', async () => {
    vi.spyOn(adminService, 'getAdminProfile').mockReturnValue({
      name: 'Super-Admin',
      phone: '+2290144242964',
      role: 'ADMIN',
      lastLogin: '2026-12-06T20:00:00.000Z',
    });
    vi.spyOn(adminService, 'getAuditLogs').mockResolvedValueOnce([]);

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Profil administrateur')).toBeInTheDocument();
    expect(screen.getByText('+2290144242964')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText('Dernières connexions')).toBeInTheDocument();
    });
  });
});
