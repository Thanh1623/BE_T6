import { pageQuery, PageQueryDto } from './page-query.dto';

describe('pageQuery', () => {
  it('keeps string params and drops check', () => {
    const dto: PageQueryDto = { range: '7', status: 'hot', check: '2', q: '' };
    expect(pageQuery(dto)).toEqual({ range: '7', status: 'hot', q: '' });
  });
});
