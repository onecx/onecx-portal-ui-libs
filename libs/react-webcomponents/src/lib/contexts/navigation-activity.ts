/** Completion of a navigation after any newer navigation has settled. */
export type NavigationOutcome = 'applied' | 'denied'

interface Activity {
  result: Promise<NavigationOutcome | 'superseded'>
  resolve: (result: NavigationOutcome | 'superseded') => void
}

/** Tracks navigation completion across superseding app, browser and Shell changes. */
export class NavigationActivity {
  private current?: Activity

  start(): Activity {
    let resolve!: Activity['resolve']
    const result = new Promise<NavigationOutcome | 'superseded'>((complete) => {
      resolve = complete
    })
    const previous = this.current
    const activity = { result, resolve }
    this.current = activity
    previous?.resolve('superseded')
    return activity
  }

  finish(activity: Activity, result: NavigationOutcome): void {
    if (this.current === activity) activity.resolve(result)
  }

  finishCurrent(result: NavigationOutcome): void {
    this.current?.resolve(result)
  }

  async follow(activity: Activity): Promise<NavigationOutcome> {
    let current = activity
    while (true) {
      const result = await current.result
      if (this.current && this.current !== current) {
        current = this.current
        continue
      }
      if (result !== 'superseded') return result
      return 'denied'
    }
  }
}
