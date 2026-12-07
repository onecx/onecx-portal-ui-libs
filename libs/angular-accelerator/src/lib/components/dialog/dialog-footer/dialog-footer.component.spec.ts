import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { OpenngIcons } from '@openng/optimus-ui/api'
import { DynamicDialogConfig, DynamicDialogRef } from '@openng/optimus-ui/dynamicdialog'
import { DialogFooterHarness, provideTranslateTestingService, TestbedHarnessEnvironment } from '../../../../../testing'
import { AngularAcceleratorModule } from '../../../angular-accelerator.module'
import { ButtonDialogConfig } from '../../../model/button-dialog'
import {
  defaultDialogData,
  defaultPrimaryButtonDetails,
  defaultSecondaryButtonDetails,
  DialogFooterComponent,
} from './dialog-footer.component'

@Component({
  standalone: false,
  template: ` <ocx-dialog-footer [config]="footerConfig"></ocx-dialog-footer> `,
})
class TestHostWithConfigComponent {
  footerConfig: ButtonDialogConfig = {
    primaryButtonDetails: {
      key: 'CUSTOM_PRI',
    },
  }
}

describe('DialogFooterComponent', () => {
  let component: DialogFooterComponent
  let fixture: ComponentFixture<DialogFooterComponent>
  let dialogFooterHarness: DialogFooterHarness

  const translations: any = {
    CUSTOM_PRI: 'primaryTranslation',
    CUSTOM_SEC: 'secondaryTranslation',
    CUSTOM_PRI_PARAM: 'primary-{{val}}',
    CUSTOM_SEC_PARAM: 'secondary-{{val}}',
    OCX_BUTTON_DIALOG: {
      CONFIRM: 'Confirm',
      CANCEL: 'Cancel',
    },
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DialogFooterComponent, TestHostWithConfigComponent],
      imports: [AngularAcceleratorModule],
      providers: [
        DynamicDialogConfig,
        DynamicDialogRef,
        provideTranslateTestingService({
          en: translations,
        }),
      ],
    }).compileComponents()
    fixture = TestBed.createComponent(DialogFooterComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
    dialogFooterHarness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DialogFooterHarness)
  })

  it('should create dialog-footer component', () => {
    expect(component).toBeTruthy()
  })

  it('should create default dialog-footer without passing config', async () => {
    // expect correct default initialization
    expect(component.dialogData().component).toEqual(undefined)
    expect(component.dialogData().componentData).toEqual({})
    expect(component.dialogData().config.primaryButtonDetails).toEqual(defaultPrimaryButtonDetails)
    expect(component.dialogData().config.secondaryButtonIncluded).toEqual(true)
    expect(component.dialogData().config.secondaryButtonDetails).toEqual(defaultSecondaryButtonDetails)

    // expect default emitted value to be label
    jest.spyOn(component.buttonClickedEmitter, 'emit')
    await dialogFooterHarness.clickPrimaryButton()

    expect(component.buttonClickedEmitter.emit).toHaveBeenCalledWith({
      button: 'primary',
      result: undefined,
      id: undefined,
    })

    jest.resetAllMocks()

    await dialogFooterHarness.clickSecondaryButton()

    expect(component.buttonClickedEmitter.emit).toHaveBeenCalledWith({
      button: 'secondary',
      result: undefined,
      id: undefined,
    })

    // expect default label
    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('Confirm')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('Cancel')
    // expect no icon
    expect(await dialogFooterHarness.getPrimaryButtonIcon()).toBe(null)
    expect(await dialogFooterHarness.getSecondaryButtonIcon()).toBe(null)
  })

  it('should not share the config between independently created instances', async () => {
    // a second, independently created fixture which is configured through the inline `config` input
    const secondFixture = TestBed.createComponent(TestHostWithConfigComponent)
    secondFixture.detectChanges()
    await secondFixture.whenStable()
    const secondComponent = secondFixture.debugElement.children[0].componentInstance as DialogFooterComponent
    const secondDialogFooterHarness = await TestbedHarnessEnvironment.harnessForFixture(
      secondFixture,
      DialogFooterHarness
    )

    // the configured instance applies its own primary button details
    expect(secondComponent.dialogData().config.primaryButtonDetails).toEqual({ key: 'CUSTOM_PRI' })
    expect(await secondDialogFooterHarness.getPrimaryButtonLabel()).toBe(translations['CUSTOM_PRI'])

    // the other instance keeps its own default config
    expect(component.dialogData().config).not.toBe(secondComponent.dialogData().config)
    expect(component.dialogData().config.primaryButtonDetails).toEqual(defaultPrimaryButtonDetails)
    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('Confirm')

    // the module level defaults are not modified by the instance above
    expect(defaultDialogData.config.primaryButtonDetails).toEqual(defaultPrimaryButtonDetails)
    expect(defaultDialogData.config.primaryButtonDetails).toBe(defaultPrimaryButtonDetails)

    // ... which is observable on a third, unconfigured fixture: it still shows the default primary button
    const thirdFixture: ComponentFixture<DialogFooterComponent> = TestBed.createComponent(DialogFooterComponent)
    const thirdComponent = thirdFixture.componentInstance
    thirdFixture.detectChanges()
    await thirdFixture.whenStable()
    const thirdDialogFooterHarness = await TestbedHarnessEnvironment.harnessForFixture(
      thirdFixture,
      DialogFooterHarness
    )

    expect(thirdComponent.dialogData().config).not.toBe(defaultDialogData.config)
    expect(thirdComponent.dialogData().config.primaryButtonDetails).toEqual(defaultPrimaryButtonDetails)
    expect(await thirdDialogFooterHarness.getPrimaryButtonLabel()).toBe('Confirm')
    expect(await thirdDialogFooterHarness.getSecondaryButtonLabel()).toBe('Cancel')
  })

  it('should create customized button-dialog with passing config', async () => {
    component.dialogData.set({
      config: {
        primaryButtonDetails: {
          key: 'CustomMain',
          icon: OpenngIcons.CHECK,
        },
        secondaryButtonIncluded: true,
        secondaryButtonDetails: {
          key: 'CustomSide',
          icon: OpenngIcons.TIMES,
        },
      },
      componentData: {},
    })

    // expect correct label
    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('CustomMain')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('CustomSide')
    // expect correct icon
    expect(await dialogFooterHarness.getPrimaryButtonIcon()).toBe(OpenngIcons.CHECK)
    expect(await dialogFooterHarness.getSecondaryButtonIcon()).toBe(OpenngIcons.TIMES)
  })

  it('should translate button keys', async () => {
    component.dialogData.set({
      config: {
        primaryButtonDetails: {
          key: 'CUSTOM_PRI',
        },
        secondaryButtonIncluded: true,
        secondaryButtonDetails: {
          key: 'CUSTOM_SEC',
        },
      },
      componentData: {},
    })

    // expect correct label
    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe(translations['CUSTOM_PRI'])
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe(translations['CUSTOM_SEC'])
  })

  it('should translate button keys with parameters', async () => {
    component.dialogData.set({
      config: {
        primaryButtonDetails: {
          key: 'CUSTOM_PRI_PARAM',
          parameters: {
            val: 'firstParam',
          },
        },
        secondaryButtonIncluded: true,
        secondaryButtonDetails: {
          key: 'CUSTOM_SEC_PARAM',
          parameters: {
            val: 'secondParam',
          },
        },
      },
      componentData: {},
    })

    // expect correct label
    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('primary-firstParam')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('secondary-secondParam')
  })

  it('should create Confirm/Cancel button-dialog when sideButton is enabled', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        secondaryButtonIncluded: true,
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('Confirm')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('Cancel')
  })

  it('should create Confirm only button-dialog when sideButton is disabled', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        secondaryButtonIncluded: false,
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('Confirm')
    expect(await dialogFooterHarness.getSecondaryButton()).toBeNull()
  })

  it('should create CustmMain/Cancel button-dialog when mainButton is defined', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        primaryButtonDetails: {
          key: 'CustomMain',
        },
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('CustomMain')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('Cancel')
  })

  it('should create Confirm/CustomSide button-dialog when sideButton is defined', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        secondaryButtonDetails: {
          key: 'CustomSide',
        },
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('Confirm')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('CustomSide')
  })

  it('should create CustomMain/CustomSide button-dialog when both buttons are defined', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        primaryButtonDetails: {
          key: 'CustomMain',
        },
        secondaryButtonDetails: {
          key: 'CustomSide',
        },
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('CustomMain')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('CustomSide')
  })

  it('should create CustomMain only button-dialog when sideButton is disabled', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        primaryButtonDetails: {
          key: 'CustomMain',
        },
        secondaryButtonIncluded: false,
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('CustomMain')
    expect(await dialogFooterHarness.getSecondaryButton()).toBeNull()
  })

  it('should create CustomMain/Cancel button-dialog when sideButton is enabled', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        primaryButtonDetails: {
          key: 'CustomMain',
        },
        secondaryButtonIncluded: true,
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('CustomMain')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('Cancel')
  })

  it('should create Confirm only button-dialog when sideButton is defined but is disabled', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        secondaryButtonDetails: {
          key: 'CustomSide',
        },
        secondaryButtonIncluded: false,
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('Confirm')
    expect(await dialogFooterHarness.getSecondaryButton()).toBeNull()
  })

  it('should create Confirm/CustomSide button-dialog when sideButton is defined and enabled', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        secondaryButtonDetails: {
          key: 'CustomSide',
        },
        secondaryButtonIncluded: true,
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('Confirm')
    expect(await dialogFooterHarness.getSecondaryButtonLabel()).toBe('CustomSide')
  })

  it('should create CustomMain only button-dialog when sideButton is defined but is disabled', async () => {
    component.dialogData.set({
      ...defaultDialogData,
      config: {
        ...defaultDialogData.config,
        primaryButtonDetails: {
          key: 'CustomMain',
        },
        secondaryButtonDetails: {
          key: 'CustomSide',
        },
        secondaryButtonIncluded: false,
      },
    })

    expect(await dialogFooterHarness.getPrimaryButtonLabel()).toBe('CustomMain')
    expect(await dialogFooterHarness.getSecondaryButton()).toBeNull()
  })

  describe('button severity', () => {
    it('should render primary button with configured severity', async () => {
      component.dialogData.set({
        config: {
          primaryButtonDetails: {
            key: 'CustomMain',
            severity: 'danger',
          },
          secondaryButtonIncluded: true,
          secondaryButtonDetails: {
            key: 'CustomSide',
            severity: 'secondary',
          },
          customButtons: [
            {
              id: 'custom1',
              key: 'CustomCustom1',
              alignment: 'right',
              severity: 'success',
            },
            {
              id: 'custom2',
              key: 'CustomCustom2',
              alignment: 'right',
              severity: 'contrast',
            },
          ],
        },
        componentData: {},
      })
      // Call private setupCustomButtons to update custom buttons signals since we set dialogData directly
      component['setupCustomButtons'](component.dialogData())

      expect(await dialogFooterHarness.getPrimaryButtonSeverity()).toBe('danger')
      expect(await dialogFooterHarness.getSecondaryButtonSeverity()).toBe('secondary')
      expect(await dialogFooterHarness.getCustomButtonSeverity('custom1')).toBe('success')
      expect(await dialogFooterHarness.getCustomButtonSeverity('custom2')).toBe('contrast')
    })

    it('should render primary, secondary, and custom buttons without severity when omitted', async () => {
      component.dialogData.set({
        config: {
          primaryButtonDetails: {
            key: 'CustomMain',
          },
          secondaryButtonIncluded: true,
          secondaryButtonDetails: {
            key: 'CustomSide',
          },
          customButtons: [
            {
              id: 'custom1',
              key: 'CustomCustom1',
              alignment: 'right',
            },
            {
              id: 'custom2',
              key: 'CustomCustom2',
              alignment: 'right',
            },
          ],
        },
        componentData: {},
      })
      // Call private setupCustomButtons to update custom buttons signals since we set dialogData directly
      component['setupCustomButtons'](component.dialogData())

      expect(await dialogFooterHarness.getPrimaryButtonSeverity()).toBeUndefined()
      expect(await dialogFooterHarness.getSecondaryButtonSeverity()).toBeUndefined()
      expect(await dialogFooterHarness.getCustomButtonSeverity('custom1')).toBeUndefined()
      expect(await dialogFooterHarness.getCustomButtonSeverity('custom2')).toBeUndefined()
    })

    it('should render all Optimus severity values correctly on primary button', async () => {
      // Test a representative set of severities to verify the feature works
      // Optimus may not remove old severity classes when changing, so we test individually
      const testSeverities: Array<
        'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'help' | 'danger' | 'contrast'
      > = ['primary', 'secondary', 'success', 'info', 'warn', 'help', 'danger', 'contrast']

      for (const severity of testSeverities) {
        // Create a fresh component instance for each severity to avoid Optimus class accumulation
        fixture.destroy()
        fixture = TestBed.createComponent(DialogFooterComponent)
        component = fixture.componentInstance
        dialogFooterHarness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DialogFooterHarness)

        component.dialogData.set({
          config: {
            primaryButtonDetails: {
              key: 'CustomMain',
              severity,
            },
            secondaryButtonIncluded: false,
          },
          componentData: {},
        })

        fixture.detectChanges()
        await fixture.whenStable()

        expect(await dialogFooterHarness.getPrimaryButtonSeverity()).toBe(severity)
      }
    })

    it('should render all Optimus severity values correctly on secondary button', async () => {
      const testSeverities: Array<
        'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'help' | 'danger' | 'contrast'
      > = ['primary', 'secondary', 'success', 'info', 'warn', 'help', 'danger', 'contrast']

      for (const severity of testSeverities) {
        fixture.destroy()
        fixture = TestBed.createComponent(DialogFooterComponent)
        component = fixture.componentInstance
        dialogFooterHarness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DialogFooterHarness)

        component.dialogData.set({
          config: {
            primaryButtonDetails: {
              key: 'CustomMain',
            },
            secondaryButtonIncluded: true,
            secondaryButtonDetails: {
              key: 'CustomSide',
              severity,
            },
          },
          componentData: {},
        })

        fixture.detectChanges()
        await fixture.whenStable()

        expect(await dialogFooterHarness.getSecondaryButtonSeverity()).toBe(severity)
      }
    })

    it('should render all Optimus severity values correctly on custom button', async () => {
      const testSeverities: Array<
        'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'help' | 'danger' | 'contrast'
      > = ['primary', 'secondary', 'success', 'info', 'warn', 'help', 'danger', 'contrast']

      for (const severity of testSeverities) {
        fixture.destroy()
        fixture = TestBed.createComponent(DialogFooterComponent)
        component = fixture.componentInstance
        dialogFooterHarness = await TestbedHarnessEnvironment.harnessForFixture(fixture, DialogFooterHarness)

        component.dialogData.set({
          config: {
            primaryButtonDetails: {
              key: 'CustomMain',
            },
            secondaryButtonIncluded: false,
            customButtons: [
              {
                id: 'customTest',
                key: 'CustomButton',
                alignment: 'right',
                severity,
              },
            ],
          },
          componentData: {},
        })
        component['setupCustomButtons'](component.dialogData())

        fixture.detectChanges()
        await fixture.whenStable()

        expect(await dialogFooterHarness.getCustomButtonSeverity('customTest')).toBe(severity)
      }
    })
  })
})
