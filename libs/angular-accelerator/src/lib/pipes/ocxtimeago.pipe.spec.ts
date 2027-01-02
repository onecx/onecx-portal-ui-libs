import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { TranslateService, provideTranslateService } from '@ngx-translate/core'
import en from '../../../assets/i18n/en.json'
import { OcxTimeAgoPipe } from './ocxtimeago.pipe'

const NOW = new Date('2024-06-15T12:00:00Z')
const SECOND = 1
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const ago = (seconds: number) => new Date(NOW.getTime() - seconds * 1000).toISOString()

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<span>{{ date | timeago }}</span>`,
})
class HostComponent {
  date = ''
}

describe('OcxTimeAgoPipe', () => {
  const markForCheck = vi.fn()

  function createPipe(): OcxTimeAgoPipe {
    return TestBed.runInInjectionContext(() => new OcxTimeAgoPipe())
  }

  /** Transforms a value and forgets the checks requested while the translation was resolved. */
  function transformValue(value: string, pipe = createPipe()): OcxTimeAgoPipe {
    pipe.transform(value)
    markForCheck.mockClear()
    return pipe
  }

  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    markForCheck.mockReset()
    TestBed.configureTestingModule({
      declarations: [HostComponent, OcxTimeAgoPipe],
      providers: [provideTranslateService(), { provide: ChangeDetectorRef, useValue: { markForCheck } }],
    })
    const translate = TestBed.inject(TranslateService)
    translate.setTranslation('en', en)
    translate.setTranslation('de', en)
    translate.use('en')
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    [30 * SECOND, 'a few seconds ago'],
    [45 * SECOND, 'a few seconds ago'],
    [46 * SECOND, 'a minute ago'],
    [90 * SECOND, 'a minute ago'],
    [91 * SECOND, '2 minutes ago'],
    [10 * MINUTE, '10 minutes ago'],
    [45 * MINUTE, '45 minutes ago'],
    [46 * MINUTE, 'an hour ago'],
    [90 * MINUTE, 'an hour ago'],
    [91 * MINUTE, '2 hours ago'],
    [5 * HOUR, '5 hours ago'],
    [22 * HOUR, '22 hours ago'],
    [23 * HOUR, 'a day ago'],
    [36 * HOUR, 'a day ago'],
    [37 * HOUR, '2 days ago'],
    [10 * DAY, '10 days ago'],
    [25 * DAY, '25 days ago'],
    [26 * DAY, 'a month ago'],
    [45 * DAY, 'a month ago'],
    [46 * DAY, '2 months ago'],
    [210 * DAY, '7 months ago'],
    [345 * DAY, '11 months ago'],
    [346 * DAY, 'a year ago'],
    [545 * DAY, 'a year ago'],
    [548 * DAY, '2 years ago'],
    [3 * 365 * DAY, '3 years ago'],
  ])('given a date %i seconds old when transformed then the text is "%s"', (age, text) => {
    expect(createPipe().transform(ago(age))).toBe(text)
  })

  it('given an invalid date when transformed then the text is empty', () => {
    expect(createPipe().transform('not a date')).toBe('')
  })

  it('given a date in a template when rendered then its age is shown', () => {
    const fixture: ComponentFixture<HostComponent> = TestBed.createComponent(HostComponent)
    fixture.componentInstance.date = ago(5 * HOUR)

    fixture.detectChanges()

    expect(fixture.nativeElement.textContent).toBe('5 hours ago')
  })

  it.each([
    ['younger than a minute', 30 * SECOND, 2 * SECOND],
    ['one minute old', MINUTE, 30 * SECOND],
    ['younger than an hour', 10 * MINUTE, 30 * SECOND],
    ['one hour old', HOUR, 5 * MINUTE],
    ['younger than a day', 5 * HOUR, 5 * MINUTE],
    ['one day old', DAY, HOUR],
    ['older than a day', 10 * DAY, HOUR],
  ])('given a value %s when transformed then the view is checked again after its interval', (_, age, interval) => {
    transformValue(ago(age))

    vi.advanceTimersByTime(interval * 1000 - 1)
    const checksBefore = markForCheck.mock.calls.length
    vi.advanceTimersByTime(1)

    expect([checksBefore, markForCheck.mock.calls.length]).toStrictEqual([0, 1])
  })

  it('given an invalid date when transformed then the view is checked again after a second', () => {
    transformValue('not a date')

    vi.advanceTimersByTime(999)
    const checksBefore = markForCheck.mock.calls.length
    vi.advanceTimersByTime(1)

    expect([checksBefore, markForCheck.mock.calls.length]).toStrictEqual([0, 1])
  })

  it('given a refreshed view when the value is transformed again then the newer age is shown', () => {
    const pipe = createPipe()
    const value = ago(30 * SECOND)
    pipe.transform(value)

    vi.advanceTimersByTime(MINUTE * 1000)

    expect(pipe.transform(value)).toBe('a minute ago')
  })

  it('given a pending refresh when another value is transformed then only the new refresh happens', () => {
    const pipe = transformValue(ago(30 * SECOND))

    transformValue(ago(10 * DAY), pipe)
    vi.advanceTimersByTime(HOUR * 1000)

    expect(markForCheck).toHaveBeenCalledTimes(1)
  })

  it('given a pending refresh when the pipe is destroyed then the view is not checked again', () => {
    const pipe = transformValue(ago(30 * SECOND))

    pipe.ngOnDestroy()
    vi.advanceTimersByTime(HOUR * 1000)

    expect(markForCheck).not.toHaveBeenCalled()
  })

  it('given a used pipe when the language changes then the view is checked again', () => {
    transformValue(ago(30 * SECOND))

    TestBed.inject(TranslateService).use('de')

    expect(markForCheck).toHaveBeenCalled()
  })

  it('given a destroyed pipe when the language changes then the view is not checked again', () => {
    const pipe = transformValue(ago(30 * SECOND))
    pipe.ngOnDestroy()

    TestBed.inject(TranslateService).use('de')

    expect(markForCheck).not.toHaveBeenCalled()
  })
})
