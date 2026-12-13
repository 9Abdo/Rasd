import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../../i18n';
import { SummaryCards } from './SummaryCards';

afterEach(() => vi.unstubAllGlobals());

describe('SummaryCards', () => {
  it('opens the selected metric explanation when its info button is clicked', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );

    render(
      <SummaryCards
        summary={{
          total: 100,
          will_leave: 30,
          will_stay: 70,
          churn_rate: 30,
          risk_levels: { low: 40, medium: 30, high: 30 },
          by_contract: {},
          high_risk_reachable: { sms: 20, email: 5, unreachable: 5 },
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'معلومات عن إجمالي المشتركين' }));

    expect(
      screen.getByText('عدد سجلات المشتركين الصالحة التي شملها هذا التحليل.'),
    ).toBeTruthy();
  });
});
