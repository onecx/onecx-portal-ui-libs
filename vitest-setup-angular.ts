import '@analogjs/vitest-angular/setup-zone'
import '@analogjs/vitest-angular/setup-serializers'
import { provideZoneChangeDetection } from '@angular/core'
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed'

const strict = process.env['ONECX_STRICT_TEMPLATES'] === 'true'

setupTestBed({
  zoneless: false,
  providers: [provideZoneChangeDetection()],
  errorOnUnknownElements: strict,
  errorOnUnknownProperties: strict,
})
