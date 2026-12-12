/* ReviewSend lead forms: any <form data-lead-site="client-key"> is sent to the
   ReviewSend lead service, which emails it to the business through Resend.
   Optional attributes: data-lead-subject, data-lead-source, data-lead-next
   (page to go to after sending), data-lead-thanks, data-lead-error. */
(function () {
  if (window.__reviewsendLeads) return
  window.__reviewsendLeads = true
  var ENDPOINT = 'https://reviewsend-leads.vercel.app/api/lead'
  var loadedAt = Date.now()

  document.addEventListener('submit', function (e) {
    var form = e.target
    if (!form || !form.matches || !form.matches('form[data-lead-site]')) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (form.checkValidity && !form.checkValidity()) { form.reportValidity && form.reportValidity(); return }

    var data = {}
    new FormData(form).forEach(function (v, k) {
      if (typeof v !== 'string' || k.charAt(0) === '_' && k !== '_honey' && k !== '_gotcha') return
      data[k] = data[k] ? data[k] + ', ' + v : v
    })
    if (data._honey || data._gotcha) return
    delete data._honey; delete data._gotcha

    var btn = form.querySelector('[type=submit], button:not([type=button])')
    var label = btn && btn.innerHTML
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…' }
    var msg = form.querySelector('.lead-msg')
    if (!msg) { msg = document.createElement('p'); msg.className = 'lead-msg'; msg.setAttribute('role', 'status'); msg.style.marginTop = '12px'; form.appendChild(msg) }
    msg.textContent = ''

    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({}, data, {
        site: form.getAttribute('data-lead-site'),
        subject: form.getAttribute('data-lead-subject') || 'New website inquiry',
        source: form.getAttribute('data-lead-source') || document.title,
        page: location.href,
        _t: loadedAt,
      })),
    })
      .then(function (r) {
        return r.json().catch(function () { return {} }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'fail') })
      })
      .then(function () {
        var next = form.getAttribute('data-lead-next')
        if (next) { location.href = next; return }
        form.reset()
        msg.textContent = form.getAttribute('data-lead-thanks') || 'Thank you! Your message was sent. We will be in touch soon.'
        msg.style.color = '#1d7a3a'
        form.dispatchEvent(new CustomEvent('lead:sent', { bubbles: true }))
      })
      .catch(function () {
        msg.textContent = form.getAttribute('data-lead-error') || 'Sorry, that did not go through. Please call us instead.'
        msg.style.color = '#b42318'
      })
      .then(function () { if (btn) { btn.disabled = false; btn.innerHTML = label } })
  }, true)
})()
