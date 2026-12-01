import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import MetadataDrawer from './MetadataDrawer';
import { makeEd, mockContent, mockService } from '../test/mockEd';

// A single-select category ("Board") on content that stores a list under it, as older content can.
const svc = () => mockService({
  readFormFields: vi.fn().mockResolvedValue([
    { code: 'name', inputType: 'text', label: 'Title', required: true, visible: true, editable: true },
    { code: 'board', inputType: 'select', label: 'Board', visible: true, editable: true },
  ]),
  readFramework: vi.fn().mockResolvedValue([
    { code: 'board', name: 'Board', index: 1, terms: [{ code: 'cbse', name: 'CBSE' }, { code: 'icse', name: 'ICSE' }] },
  ]),
});
const content = { ...mockContent, board: ['CBSE', 'ICSE'] };
const boardSelect = async () => (await screen.findByRole('option', { name: 'ICSE' })).closest('select') as HTMLSelectElement;
const save = () => fireEvent.click(screen.getByRole('button', { name: /Save changes/ }));

describe('<MetadataDrawer /> single-select field stored as a list', () => {
  it('shows the first value, not the list joined as "CBSE,ICSE"', async () => {
    render(<MetadataDrawer ed={makeEd({ drawer: 'metadata', service: svc(), content })} />);
    await waitFor(async () => expect((await boardSelect()).value).toBe('CBSE'));
  });

  // Regression: an untouched field used to be saved back as its first value, dropping the rest.
  it('leaves the stored list alone when the field is not changed', async () => {
    const saveMetadata = vi.fn();
    render(<MetadataDrawer ed={makeEd({ drawer: 'metadata', service: svc(), content, saveMetadata })} />);
    await boardSelect();
    save();
    await waitFor(() => expect(saveMetadata).toHaveBeenCalled());
    expect(saveMetadata.mock.calls[0][0]).not.toHaveProperty('board');
  });

  it('saves the new value when the author picks one (positive)', async () => {
    const saveMetadata = vi.fn();
    render(<MetadataDrawer ed={makeEd({ drawer: 'metadata', service: svc(), content, saveMetadata })} />);
    fireEvent.change(await boardSelect(), { target: { value: 'ICSE' } });
    save();
    await waitFor(() => expect(saveMetadata).toHaveBeenCalled());
    expect(saveMetadata.mock.calls[0][0]).toHaveProperty('board', 'ICSE');
  });
});
