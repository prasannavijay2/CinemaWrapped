import { describe, expect, it, vi } from 'vitest';
import { renderStoryToCanvasFallback } from './storyExport';
import { buildWrappedReport } from './wrappedReport';

describe('storyExport Canvas fallback', () => {
  it('renders a 1080x1920 PNG data URL via Canvas 2D fallback', () => {
    const fillText = vi.fn();
    const fillRect = vi.fn();
    const beginPath = vi.fn();
    const roundRect = vi.fn();
    const fill = vi.fn();
    const toDataURL = vi.fn().mockReturnValue('data:image/png;base64,MOCKPNG');

    const origCreateElement = document.createElement.bind(document);
    const spy = vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      if (tag === 'canvas') {
        return {
          width: 0,
          height: 0,
          getContext: () => ({
            fillStyle: '',
            font: '',
            fillText,
            fillRect,
            beginPath,
            roundRect,
            fill,
          }),
          toDataURL,
        } as unknown as HTMLCanvasElement;
      }
      return origCreateElement(tag);
    });

    const report = buildWrappedReport({
      userName: 'Karthik',
      movieStates: {},
      movieMap: new Map(),
      eligibleCatalogueCount: 525,
      experienceMode: 'ultimate',
      favouriteMovieId: null,
      topThreeIds: [],
      favouriteTamilMovieId: null,
      isFixtureData: true,
    });

    const result = renderStoryToCanvasFallback(
      'aurora-party',
      report,
      'https://wrapped.deepbreathecinema.com'
    );

    expect(result).toBe('data:image/png;base64,MOCKPNG');
    expect(fillText).toHaveBeenCalled();
    spy.mockRestore();
  });
});
