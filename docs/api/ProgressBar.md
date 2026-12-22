# ProgressBar

To add a Progress Bar to your task, use [Task.bar](Task.md#bar) method accepting the string pattern and progress bar parameters.

```javascript
const progress = new task.bar([template, options]);
```

## Constructor

```typescript
new ProgressBar(template?: string, options?: IProgressBarOptions)
```

### IProgressBarOptions:

| Name              | Type      | Description                                                 |
| :---------------- | :-------- | :---------------------------------------------------------- |
| `badges?`         | _boolean_ | Option to add badge                                         |
| `clear?`          | _boolean_ | Option to clear the bar on completion                       |
| `completeChar?`   | _string_  | Completion character                                        |
| `current?`        | _number_  | Current completed index                                     |
| `gradient?`       | _boolean_ | Option to add gradient to pending bar                       |
| `incompleteChar?` | _string_  | Incomplete character                                        |
| `total?`          | _number_  | Total number of ticks to complete; defaults to `100`        |
| `width?`          | _number_  | The displayed width of the progress bar defaulting to total |

### Template (ProgressBar output template)

| Name       | Description                          |
| :--------- | :----------------------------------- |
| `:bar`     | The progress bar itself              |
| `:current` | Current tick number                  |
| `:total`   | Total ticks                          |
| `:elapsed` | Time elapsed in seconds              |
| `:percent` | Completion percentage                |
| `:eta`     | Estimated completion time in seconds |
| `:rate`    | Rate of ticks per second             |

> default template: `:bar :rate/bps :percent :eta/s`

## Properties

### total

Total number of ticks to complete. The property is writable and can be changed while the progress bar is running. The ratio, percentage, ETA, completion state, and rendered output are recalculated automatically.

Changing the total before the first `tick()` is allowed, including transitions from `0` to a known value, between positive values, and back to `0`. The first `tick()` uses the most recently assigned total.

Elapsed time is measured from construction. Before the first `tick()`, elapsed time may be greater than `0`, while the ratio, percentage, and ETA remain `0` because no progress has been made.

The value must be finite, non-negative, and not less than the current progress. Otherwise, the setter throws a `RangeError`. Decreasing the total is allowed when it remains greater than or equal to the current progress. After successful completion, a new total must be greater than the current progress.

Set `total` to `0` when the total is unknown. In this state, the ratio, percentage, and ETA are `0`, and the bar is not marked as complete. Calls to `tick()` still count processed items. Once the total becomes known, assign a value greater than or equal to the current progress.

```javascript
const bar = new ProgressBar(':current/:total :percent :etas', { total: 0 });

bar.tick();
bar.total = 10; // The total becomes known after the first item is processed.
```

## Methods

### complete

Completes progress and marks it as successful

### fail

Stops the progress and marks it as failed

### render

Render output string with [Theme](Theme.md)

### skip

Stops the progress and marks it as skipped

### tick

Increases current progress on step value

#### Parameters

| Name      | Type                | Description                                                                             |
| :-------- | :------------------ | :-------------------------------------------------------------------------------------- |
| `step?`   | _number_            | Value by which the current progress will increase                                       |
| `tokens?` | _IProgressBarToken_ | Add custom tokens by adding a `{[key: string]: string}` object parameter to your method |

#### Example

```javascript
const bar = new Progress(':bar template with custom :token');

bar.tick(10, { token: `100` });
```
