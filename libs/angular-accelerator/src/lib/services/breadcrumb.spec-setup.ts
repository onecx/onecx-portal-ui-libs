import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { Router, Routes, provideRouter } from '@angular/router'
import { TranslateService, TranslationObject } from '@ngx-translate/core'
import { provideTranslateTestingService } from '@onecx/angular-testing'
import { MenuItem } from '@openng/optimus-ui/api'
import { BreadcrumbService } from './breadcrumb.service'

@Component({ template: '' })
export class PageComponent {}

export interface BreadcrumbTestApp {
  routes: Routes
  /** URL the router has reached before the service is created. */
  url: string
  translations?: Record<string, TranslationObject>
}

/** Creates the service in an application with a real router that shows the given URL, in English. */
export async function createBreadcrumbService(app: BreadcrumbTestApp): Promise<BreadcrumbService> {
  TestBed.configureTestingModule({
    providers: [provideRouter(app.routes), provideTranslateTestingService(app.translations ?? {})],
  })
  TestBed.inject(TranslateService).use('en')
  await TestBed.inject(Router).navigateByUrl(app.url)
  return TestBed.inject(BreadcrumbService)
}

/** Records every list the service generates from now on, starting with the current one. */
export function recordGeneratedItems(service: BreadcrumbService): MenuItem[][] {
  const generated: MenuItem[][] = []
  service.generatedItemsSource.subscribe((items) => generated.push(items))
  return generated
}
