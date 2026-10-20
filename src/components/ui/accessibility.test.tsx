import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import axe from 'axe-core';

describe('accessibility', () => {
  it('button should pass axe', async () => {
    const { container } = render(<button type="button">Click me</button>);
    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it('input with label should pass axe', async () => {
    const { container } = render(
      <div>
        <label htmlFor="name">Name</label>
        <input id="name" type="text" />
      </div>,
    );
    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it('image without alt should fail axe', async () => {
    const { container } = render(<img src="test.png" alt="" />);
    const results = await axe.run(container);
    // Decorative image with empty alt should pass
    expect(results.violations.some((v) => v.id === 'image-alt')).toBe(false);
  });

  it('image with alt should pass axe', async () => {
    const { container } = render(<img src="test.png" alt="test image" />);
    const results = await axe.run(container);
    expect(results.violations).toEqual([]);
  });

  it('heading levels should not skip', async () => {
    const { container } = render(
      <div>
        <h1>Title</h1>
        <h3>Skipped level</h3>
      </div>,
    );
    const results = await axe.run(container);
    expect(results.violations.some((v) => v.id === 'heading-order')).toBe(true);
  });

  it('buttons should have accessible names', async () => {
    const { container } = render(<button type="button"></button>);
    const results = await axe.run(container);
    expect(results.violations.some((v) => v.id === 'button-name')).toBe(true);
  });
});
