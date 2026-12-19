import { m } from '@/i18n/messages'
import { asI18n, type I18nString } from '@pikku/react'
import { useCallback, useEffect, useState } from 'react'
import { BroadcastResults } from './BroadcastResults.js'
import { Preview } from './Preview.js'
import { errorText, useSubscribers, type Lists, type Tags, type Templates, type Template } from './rpc.js'

const PROBLEMS: Record<Template['problems'][number]['code'], (values: string) => I18nString> = {
  UNSUPPORTED_VARIABLES: (values) => m.subscribers_problem__unsupported_variables({ values }),
  MISSING_SUBJECT: (values) => m.subscribers_problem__missing_subject({ values }),
  MISSING_UNSUBSCRIBE_LINK: (values) => m.subscribers_problem__missing_unsubscribe_link({ values }),
  MISSING_UNSUBSCRIBE_TEXT: (values) => m.subscribers_problem__missing_unsubscribe_text({ values }),
  UNSAFE_NAME: (values) => m.subscribers_problem__unsafe_name({ values }),
  RENDER_FAILED: (values) => m.subscribers_problem__render_failed({ values }),
}

const toggle = (values: string[], value: string) =>
  values.includes(value) ? values.filter((other) => other !== value) : [...values, value]

interface Choice {
  id: string
  name: string
  members: number
}

const Choices = (props: { title: I18nString; choices: Choice[]; chosen: string[]; onToggle: (id: string) => void }) => (
  <fieldset className="flex flex-col gap-1">
    <legend className="font-medium">{props.title}</legend>
    {props.choices.map((choice) => {
      const name = choice.name
      return (
        <label key={choice.id} className="flex items-center gap-2">
          <input type="checkbox" checked={props.chosen.includes(choice.id)} onChange={() => props.onToggle(choice.id)} />
          <span>{asI18n(name)}</span>
          <span className="text-sm opacity-70">{choice.members}</span>
        </label>
      )
    })}
  </fieldset>
)

export default function Broadcasts() {
  const call = useSubscribers()
  const [templates, setTemplates] = useState<Templates | null>(null)
  const [lists, setLists] = useState<Lists>([])
  const [tags, setTags] = useState<Tags>([])
  const [templateName, setTemplateName] = useState<string | null>(null)
  const [listIds, setListIds] = useState<string[]>([])
  const [tagIds, setTagIds] = useState<string[]>([])
  const [error, setError] = useState<I18nString | null>(null)
  const [sentCount, setSentCount] = useState(0)
  const [outdated, setOutdated] = useState<I18nString | null>(null)

  const load = useCallback(async () => {
    try {
      const [loadedTemplates, loadedLists, loadedTags] = await Promise.all([
        call('listBroadcastTemplates', {}),
        call('listLists', {}),
        call('listTags', {}),
      ])
      setTemplates(loadedTemplates.templates)
      setLists(loadedLists.lists)
      setTags(loadedTags.tags)
      setError(null)
    } catch (failure) {
      setError(errorText(failure))
    }
  }, [call])

  useEffect(() => {
    void load()
  }, [load])

  const selected = templates?.find((template) => template.name === templateName && !template.problems.length)

  return (
    <div className="flex h-full flex-col gap-6 overflow-auto p-6">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">{m.subscribers_broadcasts__title()}</h1>
        <button
          type="button"
          className="rounded border px-3 py-1"
          onClick={() => {
            setOutdated(null)
            void load()
          }}
        >
          {m.subscribers_action__reload()}
        </button>
      </header>
      {error && <p role="alert">{error}</p>}
      {outdated && <p role="alert">{outdated}</p>}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">{m.subscribers_templates__title()}</h2>
        <p className="text-sm opacity-70">{m.subscribers_templates__help()}</p>
        {templates === null && !error && <p>{m.subscribers_loading()}</p>}
        {templates?.length === 0 && <p>{m.subscribers_templates__empty()}</p>}
        {templates?.map((template) => {
          const { name, subject } = template
          const version = template.version.slice(0, 12)
          return (
            <div key={name} className="flex flex-col gap-1 rounded border p-3">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="subscribers-template"
                  checked={templateName === name}
                  disabled={template.problems.length > 0}
                  onChange={() => {
                    setOutdated(null)
                    setTemplateName(name)
                  }}
                />
                <span className="font-medium">{asI18n(name)}</span>
                <span className="text-sm opacity-70">{m.subscribers_templates__version({ version })}</span>
              </label>
              <span className="text-sm">{asI18n(subject)}</span>
              {template.problems.map((problem) => (
                <span key={problem.code} className="text-sm" role="note">
                  {PROBLEMS[problem.code](problem.values.join(', '))}
                </span>
              ))}
            </div>
          )
        })}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-medium">{m.subscribers_audience__title()}</h2>
        <p className="text-sm opacity-70">{m.subscribers_audience__help()}</p>
        <div className="flex flex-wrap gap-8">
          <Choices
            title={m.subscribers_audience__lists()}
            choices={lists}
            chosen={listIds}
            onToggle={(id) => setListIds((current) => toggle(current, id))}
          />
          <Choices
            title={m.subscribers_audience__tags()}
            choices={tags}
            chosen={tagIds}
            onToggle={(id) => setTagIds((current) => toggle(current, id))}
          />
        </div>
      </section>

      {selected && (listIds.length > 0 || tagIds.length > 0) ? (
        // A changed template or audience starts over, so no confirm outlives what it named.
        <Preview
          key={JSON.stringify([selected.name, selected.version, listIds, tagIds])}
          template={selected}
          listIds={listIds}
          tagIds={tagIds}
          onSent={() => {
            setOutdated(null)
            setSentCount((count) => count + 1)
          }}
          onOutdated={(message) => {
            setOutdated(message)
            void load()
          }}
        />
      ) : (
        <p>{m.subscribers_preview__choose()}</p>
      )}

      <BroadcastResults refreshKey={sentCount} />
    </div>
  )
}
