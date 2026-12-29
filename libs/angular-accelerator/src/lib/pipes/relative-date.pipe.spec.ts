import { TestBed } from '@angular/core/testing'
import { TranslateModule, TranslateService } from '@ngx-translate/core'
import { RelativeDatePipe } from './relative-date.pipe'

describe('RelativeDatePipe', () => {
  let pipe: RelativeDatePipe

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TranslateModule.forRoot()],
      providers: [RelativeDatePipe],
    })
    TestBed.inject(TranslateService).use('en')
    pipe = TestBed.inject(RelativeDatePipe)
  })

  const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000)

  it('should build the formatter from the current language', () => {
    expect(pipe.rtf.resolvedOptions().locale).toBe('en')
  })

  it.each([
    { unit: 'seconds', minutes: 0 },
    { unit: 'minutes', minutes: 5 },
    { unit: 'hours', minutes: 3 * 60 },
    { unit: 'days', minutes: 2 * 24 * 60 },
    { unit: 'weeks', minutes: 2 * 7 * 24 * 60 },
    { unit: 'months', minutes: 3 * 30 * 24 * 60 },
    { unit: 'years', minutes: 3 * 365 * 24 * 60 },
  ])('should express a date $minutes minutes ago in $unit', ({ unit, minutes }) => {
    expect(pipe.transform(minutesAgo(minutes))).toContain(unit)
  })

  it('should accept a Date object', () => {
    expect(pipe.transform(minutesAgo(5))).toContain('minute')
  })

  it('should accept an ISO string', () => {
    expect(pipe.transform(minutesAgo(5).toISOString())).toContain('minute')
  })

  it('should fall back to the current time for a non-date value', () => {
    expect(pipe.transform(undefined)).toContain('second')
  })
})