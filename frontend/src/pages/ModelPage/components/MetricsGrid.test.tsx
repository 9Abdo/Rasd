import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../../../i18n';
import { MetricsGrid } from './MetricsGrid';

afterEach(() => vi.unstubAllGlobals());

describe('MetricsGrid', () => {
  it('opens a simple explanation when a metric info button is clicked', () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );

    render(
      <MetricsGrid
        metrics={{
          train_accuracy: 80,
          accuracy: 80,
          precision: 60,
          recall: 55,
          f1: 57,
          roc_auc: 0.85,
          confusion_matrix: [[10, 2], [3, 5]],
          n_train: 100,
          n_test: 25,
        }}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'شرح الدقة الكلية' }));

    expect(
      screen.getByText('مثال: 80% تعني أن 80 من كل 100 توقع كانت صحيحة (Accuracy).'),
    ).toBeTruthy();
  });
});
