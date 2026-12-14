
REL={
'tip-calculator':['split-bill-calculator','percentage-calculator','discount-calculator','sales-tax-calculator'],
'split-bill-calculator':['tip-calculator','sales-tax-calculator','fuel-cost-calculator','percentage-calculator'],
'percentage-calculator':['discount-calculator','sales-tax-calculator','scientific-calculator','tip-calculator'],
'loan-calculator':['compound-interest-calculator','hourly-wage-calculator','percentage-calculator','tip-calculator'],
'gpa-calculator':['percentage-calculator','scientific-calculator','word-counter','stopwatch-timer'],
'age-calculator':['date-difference-calculator','due-date-calculator','bmi-calculator','time-zone-converter'],
'date-difference-calculator':['age-calculator','due-date-calculator','stopwatch-timer','time-zone-converter'],
'time-zone-converter':['date-difference-calculator','stopwatch-timer','age-calculator','temperature-converter'],
'length-converter':['weight-converter','area-volume-calculator','temperature-converter','fuel-cost-calculator'],
'weight-converter':['length-converter','cooking-converter','tdee-calculator','bmi-calculator'],
'temperature-converter':['cooking-converter','weight-converter','length-converter','time-zone-converter'],
'cooking-converter':['temperature-converter','weight-converter','length-converter','area-volume-calculator'],
'word-counter':['case-converter','qr-code-generator','password-generator','random-name-picker'],
'case-converter':['word-counter','qr-code-generator','password-generator','number-base-converter'],
'password-generator':['qr-code-generator','random-number-generator','word-counter','number-base-converter'],
'random-number-generator':['dice-roller','coin-flip','random-name-picker','password-generator'],
'random-name-picker':['random-number-generator','coin-flip','dice-roller','split-bill-calculator'],
'bmi-calculator':['tdee-calculator','weight-converter','length-converter','due-date-calculator'],
}
for t in T:
    if t['slug'] in REL: t['related']=REL[t['slug']]
