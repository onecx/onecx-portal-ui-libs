/** Completion of a navigation after any newer navigation has settled. */
export type NavigationOutcome = 'applied' | 'denied'

interface Activity {
  result: Promise<NavigationOutcome>
  resolve: (result: NavigationOutcome) => void
}

/** Tracks navigation completion across superseding app, browser and Shell changes. */
export class NavigationActivity {
  private current?: Activity

  start(): Activity {
    let resolve!: Activity['resolve']
    const result = new Promise<NavigationOutcome>((complete) => {
      resolve = complete
    })
    const previous = this.current
    const activity = { result, resolve }
    this.current = activity
    // A superseded activity is never awaited directly: follow() moves on to the newer activity.
    previous?.resolve('denied')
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
    let result = await current.result
    while (this.current !== current) {
      current = this.current as Activity
      result = await current.result
    }
    return result
  }
}
