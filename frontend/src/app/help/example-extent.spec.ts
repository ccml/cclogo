import { exampleExtent } from './example-extent';

describe('exampleExtent', () => {
  it('reconnaît un dessin à plat', () => {
    const extent = exampleExtent('REPEAT 4 [FD 100 RT 90]');
    expect(extent.points).toHaveLength(8);
    expect(extent.inSpace).toBe(false);
  });

  it('reconnaît un dessin en relief', () => {
    expect(exampleExtent('REPEAT 4 [FD 100 UP 90]').inSpace).toBe(true);
  });

  it('reconnaît un exemple qui ne dessine rien', () => {
    expect(exampleExtent('PRINT 2 + 2').points).toEqual([]);
  });
});
