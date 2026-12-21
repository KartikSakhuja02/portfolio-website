// Standard 40-pin header. Physical numbers, not BCM numbering.
// Reference: Raspberry Pi computer hardware documentation, "40-pin GPIO header".
export const PI_SOURCE = 'https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#40-pin-gpio-header';
export const PINS = [
  [1, '3V3', 'power', '3.3 V power'], [2, '5V', 'power5', '5 V power'],
  [3, 'GPIO 2', 'i2c', 'I²C SDA1'], [4, '5V', 'power5', '5 V power'],
  [5, 'GPIO 3', 'i2c', 'I²C SCL1'], [6, 'Ground', 'ground', 'Ground reference'],
  [7, 'GPIO 4', 'gpio', 'Digital input / output'], [8, 'GPIO 14', 'uart', 'UART TXD'],
  [9, 'Ground', 'ground', 'Ground reference'], [10, 'GPIO 15', 'uart', 'UART RXD'],
  [11, 'GPIO 17', 'gpio', 'Digital input / output'], [12, 'GPIO 18', 'pwm', 'PWM / PCM clock'],
  [13, 'GPIO 27', 'gpio', 'Digital input / output'], [14, 'Ground', 'ground', 'Ground reference'],
  [15, 'GPIO 22', 'gpio', 'Digital input / output'], [16, 'GPIO 23', 'gpio', 'Digital input / output'],
  [17, '3V3', 'power', '3.3 V power'], [18, 'GPIO 24', 'gpio', 'Digital input / output'],
  [19, 'GPIO 10', 'spi', 'SPI0 MOSI'], [20, 'Ground', 'ground', 'Ground reference'],
  [21, 'GPIO 9', 'spi', 'SPI0 MISO'], [22, 'GPIO 25', 'gpio', 'Digital input / output'],
  [23, 'GPIO 11', 'spi', 'SPI0 clock'], [24, 'GPIO 8', 'spi', 'SPI0 CE0'],
  [25, 'Ground', 'ground', 'Ground reference'], [26, 'GPIO 7', 'spi', 'SPI0 CE1'],
  [27, 'GPIO 0', 'id', 'ID_SD · HAT EEPROM'], [28, 'GPIO 1', 'id', 'ID_SC · HAT EEPROM'],
  [29, 'GPIO 5', 'gpio', 'Digital input / output'], [30, 'Ground', 'ground', 'Ground reference'],
  [31, 'GPIO 6', 'gpio', 'Digital input / output'], [32, 'GPIO 12', 'pwm', 'PWM'],
  [33, 'GPIO 13', 'pwm', 'PWM'], [34, 'Ground', 'ground', 'Ground reference'],
  [35, 'GPIO 19', 'pwm', 'PCM frame sync / PWM'], [36, 'GPIO 16', 'gpio', 'Digital input / output'],
  [37, 'GPIO 26', 'gpio', 'Digital input / output'], [38, 'GPIO 20', 'pcm', 'PCM data in'],
  [39, 'Ground', 'ground', 'Ground reference'], [40, 'GPIO 21', 'pcm', 'PCM data out'],
];
export const PIN_NOTES = {
  power: 'A 3.3 V supply rail for compatible peripherals.',
  power5: 'A 5 V supply rail. This is a power connection, not a GPIO signal.',
  ground: 'The common 0 V reference used to complete a circuit.',
  gpio: 'A configurable digital input or output using 3.3 V logic.',
  i2c: 'I²C uses data and clock lines to communicate with compatible sensors and other devices.',
  uart: 'The serial UART interface uses TX to transmit and RX to receive.',
  spi: 'SPI uses clock, data and chip-select signals for compatible peripherals.',
  pwm: 'This GPIO supports a common PWM or PCM alternate function, depending on the board and configuration.',
  pcm: 'PCM carries digital audio data when the matching alternate function is selected.',
  id: 'Reserved for identifying HAT boards through their EEPROM.',
};
