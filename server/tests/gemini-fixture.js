const original = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (!String(url).startsWith('https://generativelanguage.googleapis.com/'))
    return original(url, options);
  const request = JSON.parse(options.body);
  const { prompt, project, tasks } = JSON.parse(
    request.contents[0].parts[0].text,
  );
  if (!project.name || tasks.some((task) => 'assignee_id' in task))
    throw new Error('Unexpected Gemini context');
  if (prompt.includes('simulate quota'))
    return new Response(null, { status: 429 });
  if (prompt.includes('simulate invalid'))
    return Response.json({
      candidates: [
        { content: { parts: [{ text: '{"summary":"Incomplete"}' }] } },
      ],
    });
  return Response.json({
    candidates: [
      {
        content: {
          parts: [
            {
              text: JSON.stringify({
                summary: 'Test fixture response',
                evidence: [],
                findings: ['One test finding'],
                actions: ['Review the proposed records.'],
                risk: 'Low',
                markdown: '# Test documentation',
                tasks: [
                  {
                    title: 'Fixture task',
                    description: 'Review and approve the draft.',
                    hours: 3,
                    priority: 'Medium',
                  },
                ],
                milestones: [
                  { title: 'Fixture milestone', days: 10, weight: 15 },
                ],
              }),
            },
          ],
        },
      },
    ],
  });
};
