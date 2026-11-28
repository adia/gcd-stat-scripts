# -*- coding: utf-8 -*-

import django
import sys
from django.db import connection
from django.template import Template, Context

django.setup()

from apps.gcd.models import Issue
from apps.gcd.models.story import STORY_TYPES

def main():
    t = Template('''<!DOCTYPE HTML>
<html>
<head>
  <title>Issues with more indexed pages than total pages</title>
  <meta charset='utf-8'>
  <link rel='stylesheet' href='style.css' type='text/css'>
</head>
<body>
{% spaceless %}
<h1>Issues with more indexed pages than total pages</h1>
<p>{{ issue_list|length }} issues; updated {% now "r" %}</p>
{% regroup issue_list by series.publisher as grouped_issue_list %}
{% for publisher, issues in grouped_issue_list %}
    <div class="publisher">
        <h2><img src='https://www.comics.org/static/img/gcd/flags/{{ publisher.country.code }}.png' alt='{{ publisher.country.name }}'> {{ publisher }}</h2>
    {% for issue in issues %}
        {% ifchanged issue.series %}
            <h3>{{ issue.series }}</h3>
        {% endifchanged %}
            <p><a href="https://www.comics.org{{ issue.get_absolute_url }}">{{ issue }}</a>
               ({{ issue.indexed_pages|floatformat }} / {{ issue.page_count|floatformat }}{% if issue.page_count_uncertain %}?{% endif %} pg)</p>
    {% endfor %}
    </div>
{% endfor %}
<script src='page-count-filter.js'></script>
</body>
</html>
{% endspaceless %}
''')
    with connection.cursor() as cursor:
        cursor.execute('''
            SELECT i.id, s.indexed_pages
            FROM (
                SELECT issue_id, SUM(page_count) AS indexed_pages
                FROM gcd_story
                WHERE deleted = 0
                GROUP BY issue_id
            ) s
            JOIN gcd_issue i ON i.id = s.issue_id
            WHERE i.deleted = 0
              AND s.indexed_pages > i.page_count
              AND NOT EXISTS (
                  SELECT 1 FROM gcd_story t
                  WHERE t.issue_id = i.id AND t.type_id = %s AND t.deleted = 0
              )
        ''', [STORY_TYPES['insert']])
        indexed_pages_by_id = dict(cursor.fetchall())

    if indexed_pages_by_id:
        issue_list = list(
            Issue.objects.filter(id__in=list(indexed_pages_by_id))
            .select_related('series__publisher__country', 'series__country')
            .order_by('series__country__name', 'series__publisher__name', 'series__sort_name')
        )
        for issue in issue_list:
            issue.indexed_pages = indexed_pages_by_id[issue.id]
    else:
        issue_list = []

    sys.stdout.buffer.write(t.render(Context({'issue_list': issue_list})).encode('utf8'))

if __name__ == '__main__':
    main()


