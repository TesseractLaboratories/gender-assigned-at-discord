import React from 'react';
import { Button } from './Button';

interface HelpProps {
  onClose: () => void;
}

export const Help: React.FC<HelpProps> = ({ onClose }) => {
  return (
    <div className="help">
      <div className="help__header">
        <div className="help__header-left">
          <img 
            src="/tesseract_white.png" 
            alt="Tesseract Logo" 
            className="help__logo"
          />
          <h1>Help & Information</h1>
        </div>
        <Button variant="secondary" size="small" onClick={onClose}>
          ← Back
        </Button>
      </div>

      <div className="help__content">
        <section className="help__section">
          <h2>Should you trust this page?</h2>
          <p>
            Absolutely not. This is an arbitrary page on the internet asking you to upload a bunch of user data that's almost certainly too big a file for you to have <em>really</em> reviewed (and if you have, my condolences) to be processed who-knows-where server-side and ostensibly kept only in transit. I mean, <em>I</em> know how I designed the backend of this thing, and I can tell you there's no persistence layer, but honestly the only reason that should carry any weight is if you know me and would generally trust me with an arbitrary user data package. Even then, you should know that really the only encryption this webapp uses is maybe what it gets from HTTPS (which is self-signed, which your browser will warn you about). If you're cool with all that, have some fun with graphs! 😃
          </p>
        </section>

        <section className="help__section">
          <h2>How do I get my data from Discord?</h2>
          <p>
            If you go to your settings, under <code>Settings &gt; Privacy &amp; Safety &gt; Request All My Data</code>, Discord will email you a huge zip after a few days. You can find your predictive data in <code>/activity/analytics/events-*.json</code>. It's probably huge - to get it under the size limit for this webapp, you'll want to run <code>grep "predicted_" &lt;YOUR_FILE_NAME&gt; &gt; predictions.json</code> from a console to pull just the predictions out into a much smaller file. For all that's holy, don't open a GB+ file in a normal text editor, your computer will be so mad at you. If you don't have access to a terminal that has grep, you can probably find other tools to do it. The important thing is that there's one data point per line, and you want the lines with "predicted_" in them.
          </p>
        </section>

        <section className="help__section">
          <h2>Why does this data exist?</h2>
          <p>
            I mean probably not <em>great</em> reasons, it does feel more than a little bit sketchy. Probably for advertising and/or General Capitalism Purposes. I made graphs and charts because if they're gonna mine my data, I might as well also get some use out of it myself.
          </p>
          <p>
            <strong>NOTE</strong> - using this tool doesn't make Discord store any more or any less data about you. It just uses the existing data they have so far.
          </p>
        </section>

        <section className="help__section">
          <h2>My file doesn't have stuff in it?</h2>
          <p>
            You probably asked Discord not to save your data at some point. Sorry and/or congratulations - you won't be able to dig in your analytics, because Discord didn't make them.<br />
            (these settings are under "Data & Privacy" in the app if your file <em>does</em> have stuff and you don't want it to)
          </p>
        </section>

        <section className="help__section">
          <h2>How do the tables work?</h2>
          <p>
            The basic columns are the date of the prediction (day_pt), followed by the category Discord was most confident predicting that day (prediction), and the % confidence it had in that guess (prediction_confidence). After that, the % confidence in each category of that group (such as male, female, non-binary). These categories should all add up to 100% (not accounting for rounding), since they're each a <em>proportion</em> of Discord's total confidence. The category with the highest confidence is the prediction from earlier.
          </p>
          <p>
            In "Advanced" mode you can also see the version date of the model used for the prediction, and your user ID (which should always be the same). Downloading a CSV will always give the advanced data, plus the raw percentage values (formatted as decimal numbers).
          </p>
        </section>

        <section className="help__section">
          <h2>How does the simple graph work?</h2>
          <p>
            This is a stacked bar chart. The size of each color represents the proportion of Discord's confidence on that day. It's important to note that the order of the colors doesn't mean anything - non-binary isn't a "higher" percentage than male or female, what you're looking at is the size of the color portions on each bar, relative to the other color portions. The graph shows you ratios as they relate to each other.
          </p>
        </section>

        <section className="help__section">
          <h2>How does the advanced graph work?</h2>
          <p>
            The colorful part is the same as the bar chart, just smoother. This graph really just adds two new values: the predicted category and the prediction confidence.
          </p>
          <p>
            The prediction category (solid black line) shows which category was Discord's best guess on that day, looking at the second vertical axis on the right side. The grey dotted line shows how confident Discord was in its best guess that day. Unlike the stacked colors, this <em>does</em> measure a total value, with a higher dot meaning more confidence, up to 100% at the top.
          </p>
        </section>

        <section className="help__section help__credit">
          <p>
            Credit to <a href="https://benjojo.co.uk/u/benjojo/h/3RDQ97768tt28Tk321" target="_blank" rel="noopener noreferrer">Benjojo</a> for inspiring this idea.
          </p>
        </section>
      </div>
    </div>
  );
};