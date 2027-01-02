import { LiveAnnouncer } from '@angular/cdk/a11y'
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { Component, signal, viewChild } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms'
import { provideRouter } from '@angular/router'
import { SearchHeaderHarness } from '@onecx/angular-accelerator/testing'
import { CONFIG_KEY } from '@onecx/angular-integration-interface'
import {
  ConfigurationServiceMock,
  provideAppStateServiceMock,
  provideConfigurationServiceMock,
  provideUserServiceMock,
} from '@onecx/angular-integration-interface/mocks'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import userEvent from '@testing-library/user-event'
import type { MockInstance } from 'vitest'
import { AngularAcceleratorModule } from '../../angular-accelerator.module'
import { SearchHeaderComponent } from './search-header.component'

@Component({
  standalone: false,
  template: `
    <ocx-search-header [searchResultsCount]="resultsCount()" (searched)="searched()" (resetted)="resetted()">
      <form [formGroup]="form">
        <input id="name" formControlName="name" />
        <input id="status" formControlName="status" />
        @if (internalFieldVisible()) {
          <input id="internal" formControlName="internal" />
        }
      </form>
    </ocx-search-header>
  `,
})
class SearchPageComponent {
  readonly searchHeader = viewChild.required(SearchHeaderComponent)
  readonly internalFieldVisible = signal(true)
  readonly resultsCount = signal<number | null>(null)
  readonly form = new FormGroup({
    name: new FormControl<string | null>('Ann'),
    status: new FormControl<string | null>(''),
    internal: new FormControl<string | null>('x'),
  })
  readonly searched = vi.fn()
  readonly resetted = vi.fn()
}

describe('SearchHeaderComponent search and reset', () => {
  let fixture: ComponentFixture<SearchPageComponent>
  let page: SearchPageComponent

  async function render(): Promise<void> {
    fixture.detectChanges()
    await fixture.whenStable()
    fixture.detectChanges()
  }

  function searchHeaderHarness(): Promise<SearchHeaderHarness> {
    return TestbedHarnessEnvironment.loader(fixture).getHarness(SearchHeaderHarness)
  }

  /** Records the search field values the search header reports, e.g. to the search config slot. */
  function recordFieldValues(): { [key: string]: unknown }[] {
    const reported: { [key: string]: unknown }[] = []
    page.searchHeader().fieldValues$?.subscribe((values) => reported.push(values))
    return reported
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [SearchPageComponent],
      imports: [ReactiveFormsModule, AngularAcceleratorModule],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideAppStateServiceMock(),
        provideUserServiceMock(),
        provideConfigurationServiceMock(),
        provideTranslateTestingService({ en: require('../../../../assets/i18n/en.json') }),
      ],
    }).compileComponents()
    await TestBed.inject(ConfigurationServiceMock).setProperty(CONFIG_KEY.ONECX_PORTAL_SEARCH_BUTTONS_REVERSED, 'false')
    fixture = TestBed.createComponent(SearchPageComponent)
    page = fixture.componentInstance
  })

  describe('search', () => {
    it('given a search header, when the search button is clicked, then one search is requested', async () => {
      await render()

      await (await searchHeaderHarness()).clickSearchButton()

      expect(page.searched).toHaveBeenCalledTimes(1)
    })

    it('given the focus is in a text input of the search fields, when Enter is pressed, then one search is requested', async () => {
      await render()
      fixture.nativeElement.querySelector('#name').focus()

      await userEvent.setup().keyboard('{Enter}')

      expect(page.searched).toHaveBeenCalledTimes(1)
    })

    it('given a search header, when the search button is clicked, then no reset is requested', async () => {
      await render()

      await (await searchHeaderHarness()).clickSearchButton()

      expect(page.resetted).not.toHaveBeenCalled()
    })
  })

  describe('reset', () => {
    it('given a search header, when the reset button is clicked, then one reset is requested', async () => {
      await render()

      await (await searchHeaderHarness()).clickResetButton()

      expect(page.resetted).toHaveBeenCalledTimes(1)
    })

    it('given a search header, when the reset button is clicked, then no search is requested', async () => {
      await render()

      await (await searchHeaderHarness()).clickResetButton()

      expect(page.searched).not.toHaveBeenCalled()
    })
  })

  describe('search field values', () => {
    it('given a filled field and an empty field, when the form was not changed yet, then the filled value is reported and the empty one as undefined', async () => {
      await render()

      const reported = recordFieldValues()

      await vi.waitFor(() => expect(reported).toStrictEqual([{ name: 'Ann', status: undefined, internal: 'x' }]))
    })

    it('given a field of the form that is not shown, when the values are reported, then its value is left out', async () => {
      page.internalFieldVisible.set(false)
      await render()

      const reported = recordFieldValues()

      await vi.waitFor(() =>
        expect(reported.at(-1)).toStrictEqual({ name: 'Ann', status: undefined, internal: undefined })
      )
    })

    it('given reported values, when the user changes a field, then the changed values are reported', async () => {
      await render()
      const reported = recordFieldValues()

      page.form.patchValue({ status: 'active' })

      await vi.waitFor(() => expect(reported.at(-1)).toStrictEqual({ name: 'Ann', status: 'active', internal: 'x' }))
    })
  })

  describe('announcement', () => {
    let announce: MockInstance<LiveAnnouncer['announce']>

    beforeEach(() => {
      announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce').mockResolvedValue()
    })

    afterEach(() => {
      announce.mockRestore()
    })

    it('given a result count of 5, when the search button is clicked, then the count is announced politely once', async () => {
      page.resultsCount.set(5)
      await render()

      await (await searchHeaderHarness()).clickSearchButton()

      await vi.waitFor(() => expect(announce.mock.calls).toEqual([['5 results found', 'polite']]))
    })

    it('given a result count of 0, when the search button is clicked, then no results are announced politely', async () => {
      page.resultsCount.set(0)
      await render()

      await (await searchHeaderHarness()).clickSearchButton()

      await vi.waitFor(() => expect(announce.mock.calls).toEqual([['No results found', 'polite']]))
    })
  })
})
