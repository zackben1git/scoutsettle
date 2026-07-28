import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { writeRunJournal } from './domain/run-journal';
import { App } from './App';

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('App', () => {
  it('renders the reviewer goal and blocks malformed budgets', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Set the goal.Agents settle the rest.' })).toBeVisible();
    const input = screen.getByRole('textbox', { name: /Maximum budget/ });
    await user.clear(input);
    await user.type(input, '1e3');
    expect(screen.getByRole('button', { name: /Run autonomous purchase/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Connect Sphere' })).toBeEnabled();
    expect(screen.getByText('Viewer wallet: identity only')).toBeVisible();
  });

  it('locks fresh payment and offers original-transfer recovery after reload', () => {
    writeRunJournal(localStorage, {
      version: 1,
      sessionId: 'deadbeef',
      orderId: crypto.randomUUID(),
      cityId: 'singapore',
      maxBudgetDisplay: '0.02',
      state: 'settling',
      paymentRequestId: 'request-1',
      updatedAt: new Date().toISOString(),
    });
    render(<App />);
    expect(screen.getByRole('button', { name: 'Resume original transfer' })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Run autonomous purchase/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'New run' })).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/will not create a new payment/i);
  });
});
