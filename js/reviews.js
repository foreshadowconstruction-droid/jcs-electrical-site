/* JCS Electrical: the Google review cards shown on the landing pages.
   One copy here, loaded by every page that has a reviews slider with id="reviewsTrack". */
(function () {
  var reviews = [
    { initials: "A", cls: "gr-avatar-slate", name: "Alex Murray", meta: "3 reviews • 0 photos", time: "39 weeks ago", tag: "Great price • $800–1,000", title: null, text: "JCS electrical was fantastic to work with. They are super responsive, everything was completed quick and they saved me lots of money offering different solutions to my issues. I would highly recommend them and I will gladly go to them again for any work I need done in the future." },
    { initials: "DS", cls: "gr-avatar-dark", name: "Daniel Savchik", meta: "Local Guide • 23 reviews • 6 photos", time: "28 weeks ago", tag: null, title: "Great price", text: "Justin knocked it out of the park on my Tesla charger install. Super quick to respond, easy to communicate with, and showed up ready to get it done right. The whole process was smooth, clean work, no shortcuts, and everything looks great. You can tell he knows what he’s doing." },
    { initials: "MD", cls: "gr-avatar-dark", name: "Manny Dunham", meta: "3 reviews • 0 photos", time: "46 weeks ago", tag: "Reasonable price • $2,000+", title: null, text: "Fast reliable work. Definitely a I’ll use them again." },
    { initials: "L", cls: "gr-avatar-blue", name: "Laura Davis", meta: "5 reviews • 0 photos", time: "49 weeks ago", tag: null, title: null, text: "Khalid and Malachi were awesome, professional and did a great job repairing my electrical issue !" },
    { initials: "E", cls: "gr-avatar-indigo", name: "Eddie Sanchez", meta: "3 reviews • 6 photos", time: "Jul 13, 2025", tag: null, title: null, text: "I’ve worked with JCS Electric since the early days, and the quality of their work has remained solid across every project. They’re dependable, efficient, and consistently deliver clean, professional electrical installations that meet code and hold up over time." },
    { initials: "AJ", cls: "gr-avatar-dark", name: "ashish jain", meta: "Local Guide • 20 reviews • 0 photos", time: "Jun 6, 2025", tag: "Reasonable price", title: null, text: "I recently call JCS to fix a switch in one of my bathroom. I was helped by Dustin who was thorough professional. He understood the problem, explained it very clearly and then properly fixed it. Whole process of scheduling, getting someone to help was very smooth. Best part is that JCS have an AI enabled automated system to answer their call which works really well." },
    { initials: "AO", cls: "gr-avatar-slate", name: "Amy O'Neill", meta: "8 reviews • 1 photo", time: "Apr 10, 2025", tag: null, title: null, text: "We hired JCS Electrical to install a whole home generator after losing power for a week following the last bomb cyclone. Justin provided a comprehensive report with generator options based on our needs. He was very communicative and professional throughout the entire process and handled all the necessary permits and contractors. I would highly recommend JCS Electrical and plan to hire them again!" },
    { initials: "m", cls: "gr-avatar-purple", name: "mike7great", meta: "5 reviews • 0 photos", time: "Apr 27, 2025", tag: null, title: null, text: "They do things neat and are very knowledgeable. They explained all their actions, so I felt confidence in their job of setting up and wiring light fixtures in a bedroom. Would recommend them to a friend." },
    { initials: "D", cls: "gr-avatar-teal", name: "Devanshu Singh", meta: "2 reviews • 3 photos", time: "Apr 5, 2025", tag: null, title: null, text: "Such a pleasant and professional experience. From now on, JCS electrical will be my go to service for my beloved home. Couldn’t entrust a better team with this responsibility." },
    { initials: "C", cls: "gr-avatar-magenta", name: "Chris Hopwo", meta: "2 reviews • 0 photos", time: "Mar 20, 2025", tag: null, title: null, text: "JCS Electrical was responsive, professional and on time for our appointment. The work was excellent, completed in a timely matter at the price we were quoted. We recommend them for any work you need done." }
  ];

  var googleLogo = '<div class="gr-google-logo" aria-label="Google Review"><svg width="20" height="20" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg></div>';

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function cardHtml(r, hidden) {
    return '' +
      '<div class="google-review-card"' + (hidden ? ' aria-hidden="true"' : '') + '>' +
        '<div class="gr-header">' +
          '<div class="gr-author-info">' +
            '<div class="gr-avatar ' + r.cls + '">' + esc(r.initials) + '</div>' +
            '<div>' +
              '<div class="gr-author-name">' + esc(r.name) + ' <span class="gr-ext-icon">↗</span></div>' +
              '<div class="gr-author-subtext">' + esc(r.meta) + '</div>' +
            '</div>' +
          '</div>' +
          googleLogo +
        '</div>' +
        '<div class="gr-rating-row"><div class="gr-stars">★★★★★</div><span class="gr-time">' + esc(r.time) + '</span></div>' +
        (r.tag ? '<div class="gr-tag-pill">' + esc(r.tag) + '</div>' : '') +
        (r.title ? '<div class="gr-review-title">' + esc(r.title) + '</div>' : '') +
        '<p class="gr-review-text">' + esc(r.text) + '</p>' +
      '</div>';
  }

  var html = reviews.map(function (r) { return cardHtml(r, false); }).join('') +
             reviews.map(function (r) { return cardHtml(r, true); }).join('');
  document.getElementById('reviewsTrack').innerHTML = html;
})();
