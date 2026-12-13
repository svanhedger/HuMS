# Huron Musical Speech (HuMS) Corpus, full version (version 2, December 2026)

## Files
- **sounds/**: the 4,834 speech excerpts (WAV, 44.1 kHz, mono)
- **spectrograms/**: one power spectrogram per excerpt (PNG)
- **HuMS-Complete.csv**: one row per excerpt, with the internal-rater means (**MEAN_MELODIC**, **MEAN_RHYTHMIC**, **MEAN_PLEASANT**, **MEAN_MUSICAL**), metadata, transcriptions, syllable counts, and all acoustic measures

## Audio processing
Leading and trailing silence was trimmed from each excerpt (50 ms retained on each side; 188 excerpts lost more than 20 ms), and each excerpt was root mean square normalized to -20 dB relative to full scale. Where this level would have caused clipping, a look-ahead peak limiter (at most 6 dB of gain reduction) was applied (373 excerpts); 40 excerpts remain slightly below -20 dB (**Below_Target_RMS**). 683 excerpts that were clipped in version 1 were rebuilt from the original recordings (**Restored_From_Original**).

## Acoustic measures
All measures were computed from the version 2 audio with librosa: length, tempo, F0 mean, standard deviation, minimum, maximum and stability (pYIN, 65 to 520 Hz), spectral centroid, bandwidth, contrast, flatness and rolloff, 12 chroma values (short-time Fourier transform chromagram) and their white-key mean, and the mean and standard deviation of 13 mel-frequency cepstral coefficients. **Speaking_Rate** is the mean of the automatic (**Syllables.A**) and manual (**Syllables.M**) syllable counts divided by **Length**.

Changes from version 1:
- **Chroma_Ds** previously repeated **Chroma_C**; this is fixed.
- All values were recomputed (version 1 values had been computed on the audio before normalization, which mainly affected **MFCC_01_mean**).
- **F0_source** records where the F0 values come from: the default pYIN pass; a 10-ms pYIN fallback for excerpts in which the default pass found no voiced frames (32 excerpts); or none (29 excerpts have no reliable F0 estimate).
- Within-syllable F0 measures. Syllable nuclei are detected from the intensity contour (after de Jong & Wempe, 2009; **Syllables_Auto**, r = .80 with the manual counts), and **Syll_F0_n** is the number of syllables with enough voiced frames. **F0_stability_syll** is minus the mean absolute F0 change between adjacent 10-ms frames within syllables, in semitones per second (closer to 0 = steadier pitch). **F0_sd_syll** is the mean within-syllable F0 standard deviation and **F0_glide_syll** the mean start-to-end F0 change within syllables, both in semitones.
- Speech/song measures based on Albouy et al. (2024, *Nature Communications*): **STM_SVM_Score** (linear classifier trained on their 390 speech/song pairs; positive = song-like), **STM_SVM_pSong**, **STM_Class**, **STM_ClusterIndex**, and **STM_QC_SilentProp**.
- Documentation columns: **Trimmed_s**, **Limiter_Max_dB**, **Below_Target_RMS**, **Restored_From_Original**, and **Rated_Untrimmed** (1 = the internal-rater means are based on an untrimmed version of the excerpt that contained long digital silence; 39 excerpts).

## Naming conventions
{audience}_{sex}_{iso_language}_{book}-{chapter}-{excerpt}.wav, where audience is a (adult-directed) or c (child-directed), sex is f or m, iso_language is the ISO 639 code, and book is an arbitrary number distinguishing recordings with the same audience, sex and language.

## Acknowledgments
This work was supported by a Social Sciences and Humanities Research Council (SSHRC) Insight Development Grant.
