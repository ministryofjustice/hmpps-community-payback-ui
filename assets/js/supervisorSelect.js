import paths from '../../server/paths'

const config = {
  moduleName: 'cpb-supervisor-select',
  fallbackFormId: 'filter-supervisor-no-js',
  supervisorRowId: 'filter-supervisor-row',
  jsTemplateId: 'filter-supervisor-js',
  teamInputId: 'team',
  supervisorInputId: 'supervisor',
  providerInputId: 'provider',
  defaultSupervisorOption: { value: '', text: 'Choose a supervisor' },
  redirectUrl: '/',
}

export default function initSupervisorSelect() {
  document.addEventListener('DOMContentLoaded', initSelectModule)
}

async function initSelectModule() {
  const module = document.querySelector(`[data-module="${config.moduleName}"]`)
  if (!module) {
    return
  }

  const teamForm = document.getElementById(config.fallbackFormId)

  if (teamForm) {
    config.redirectUrl = teamForm.getAttribute('action') || config.redirectUrl
    replaceTeamForm(teamForm)

    const teamSelect = document.getElementById(config.teamInputId)

    teamSelect.addEventListener('change', async () => changeSupervisors(teamSelect))
  }
}

async function changeSupervisors(teamSelect) {
  const supervisorsSelect = document.getElementById(config.supervisorInputId)
  const teamCode = teamSelect.options[teamSelect.selectedIndex].value
  const providerCode = document.getElementById(config.providerInputId).value

  supervisorsSelect.setAttribute('disabled', 'disabled')

  if (teamCode !== '') {
    await populateSupervisorList(providerCode, teamCode, supervisorsSelect)
  } else {
    const defaultOption = buildOption(config.defaultSupervisorOption)
    supervisorsSelect.replaceChildren(defaultOption)
  }
}

async function populateSupervisorList(providerCode, teamCode, supervisorsSelect) {
  await fetch(paths.data.supervisors({ providerCode, teamCode }))
    .then(async result => {
      if (result.status === 401) {
        window.location.href = config.redirectUrl
        return null
      }

      if (!result.ok) {
        return handleError()
      }

      const { options } = await result.json()
      return options
    })
    .then(supervisors => {
      if (supervisors && document.getElementById(config.teamInputId).value === teamCode) {
        supervisorsSelect.removeAttribute('disabled')
        const supervisorsItems = supervisors.map(buildOption)
        supervisorsSelect.replaceChildren(...supervisorsItems)
      }
    })
    .catch(_ => handleError())
}

function handleError() {
  window.location.href = paths.error.pattern
  return null
}

function buildOption(item) {
  const option = document.createElement('option')
  option.value = item.value
  option.text = item.text
  return option
}

function replaceTeamForm(teamForm) {
  const supervisorRow = document.getElementById(config.supervisorRowId)
  const template = document.getElementById(config.jsTemplateId)
  const clone = document.importNode(template.content, true)
  teamForm.parentElement.removeChild(teamForm)
  supervisorRow.replaceWith(clone)
}
